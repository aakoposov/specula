"""
Общая конфигурация для pytest.

Добавляет `backend/` в sys.path, чтобы тесты могли импортировать `app.*`
так же, как это делает uvicorn из корня backend/.
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
