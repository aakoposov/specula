"""Роуты аутентификации: /register, /login, /me, /change-password."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, Field

from ..models.schemas import LoginRequest, RegisterRequest, TokenResponse
from ..services import auth_service


router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


async def get_current_email(token: Optional[str] = Depends(oauth2_scheme)) -> str:
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token missing")
    email = auth_service.decode_token(token)
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    return email


@router.post("/register", response_model=TokenResponse)
async def register(body: RegisterRequest) -> TokenResponse:
    user = auth_service.create_user(body.email, body.password)
    if user is None:
        raise HTTPException(status_code=400, detail="Пользователь с таким email уже существует")
    token = auth_service.create_access_token(user["email"])
    return TokenResponse(access_token=token, email=user["email"])


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest) -> TokenResponse:
    user = auth_service.authenticate(body.email, body.password)
    if user is None:
        raise HTTPException(status_code=401, detail="Неверный email или пароль")
    token = auth_service.create_access_token(user["email"])
    return TokenResponse(access_token=token, email=user["email"])


@router.get("/me")
async def me(email: str = Depends(get_current_email)) -> dict:
    info = auth_service.get_user_info(email)
    if not info:
        # Токен валиден, но юзер удалён из БД
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return info


class ChangePasswordRequest(BaseModel):
    old_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=100)


@router.post("/change-password")
async def change_password(
    body: ChangePasswordRequest,
    email: str = Depends(get_current_email),
) -> dict:
    ok = auth_service.change_password(email, body.old_password, body.new_password)
    if not ok:
        raise HTTPException(status_code=400, detail="Неверный текущий пароль")
    return {"ok": True}
