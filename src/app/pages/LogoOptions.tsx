export function LogoOptions() {
  // Вариант 1: Геометрический (круги и треугольники)
  const LogoGeometric = ({ className = "w-24 h-24" }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Outer eye circles */}
      <circle cx="35" cy="45" r="18" stroke="#1e293b" strokeWidth="3" fill="none" />
      <circle cx="65" cy="45" r="18" stroke="#1e293b" strokeWidth="3" fill="none" />

      {/* White fills */}
      <circle cx="35" cy="45" r="15" fill="white" />
      <circle cx="65" cy="45" r="15" fill="white" />

      {/* Pupils */}
      <circle cx="35" cy="45" r="7" fill="#1e293b" />
      <circle cx="65" cy="45" r="7" fill="#1e293b" />

      {/* Ear triangles */}
      <path d="M 20 28 L 28 20 L 28 32 Z" fill="#6366f1" />
      <path d="M 80 28 L 72 20 L 72 32 Z" fill="#6366f1" />

      {/* Beak */}
      <path d="M 50 58 L 46 66 L 54 66 Z" fill="#f59e0b" />
    </svg>
  );

  // Вариант 2: Линейный минимализм (только контуры)
  const LogoLinear = ({ className = "w-24 h-24" }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Eyes outline only */}
      <circle cx="35" cy="48" r="16" stroke="#1e293b" strokeWidth="2.5" />
      <circle cx="65" cy="48" r="16" stroke="#1e293b" strokeWidth="2.5" />

      {/* Simple dot pupils */}
      <circle cx="35" cy="48" r="5" fill="#1e293b" />
      <circle cx="65" cy="48" r="5" fill="#1e293b" />

      {/* Curved ears/eyebrows */}
      <path d="M 22 32 Q 28 24, 35 30" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M 65 30 Q 72 24, 78 32" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" />

      {/* Simple V beak */}
      <path d="M 45 60 L 50 66 L 55 60" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );

  // Вариант 3: Округлый милый стиль
  const LogoCute = ({ className = "w-24 h-24" }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Large soft circles for eyes */}
      <circle cx="35" cy="48" r="20" fill="#f1f5f9" stroke="#1e293b" strokeWidth="2" />
      <circle cx="65" cy="48" r="20" fill="#f1f5f9" stroke="#1e293b" strokeWidth="2" />

      {/* Big pupils */}
      <circle cx="38" cy="50" r="9" fill="#1e293b" />
      <circle cx="68" cy="50" r="9" fill="#1e293b" />

      {/* Light reflection dots */}
      <circle cx="35" cy="46" r="3" fill="white" />
      <circle cx="65" cy="46" r="3" fill="white" />

      {/* Rounded ears */}
      <circle cx="20" cy="30" r="6" fill="#6366f1" />
      <circle cx="80" cy="30" r="6" fill="#6366f1" />

      {/* Small beak */}
      <path d="M 50 62 L 47 68 L 53 68 Z" fill="#f59e0b" />
    </svg>
  );

  // Вариант 4: Строгий корпоративный
  const LogoCorporate = ({ className = "w-24 h-24" }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Hexagonal eyes */}
      <path d="M 35 32 L 45 37 L 45 47 L 35 52 L 25 47 L 25 37 Z" stroke="#1e293b" strokeWidth="2" fill="white" />
      <path d="M 65 32 L 75 37 L 75 47 L 65 52 L 55 47 L 55 37 Z" stroke="#1e293b" strokeWidth="2" fill="white" />

      {/* Square pupils */}
      <rect x="31" y="41" width="8" height="8" fill="#1e293b" />
      <rect x="61" y="41" width="8" height="8" fill="#1e293b" />

      {/* Angular ears */}
      <path d="M 20 25 L 30 20 L 30 32" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 80 25 L 70 20 L 70 32" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Triangle beak */}
      <path d="M 50 60 L 45 68 L 55 68 Z" fill="#f59e0b" />
    </svg>
  );

  // Вариант 5: Абстрактный модерн
  const LogoModern = ({ className = "w-24 h-24" }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Abstract eye shapes */}
      <ellipse cx="32" cy="50" rx="18" ry="22" fill="#6366f1" opacity="0.15" />
      <ellipse cx="68" cy="50" rx="18" ry="22" fill="#6366f1" opacity="0.15" />

      {/* Eye outlines */}
      <ellipse cx="32" cy="50" rx="14" ry="18" stroke="#1e293b" strokeWidth="2" fill="white" />
      <ellipse cx="68" cy="50" rx="14" ry="18" stroke="#1e293b" strokeWidth="2" fill="white" />

      {/* Asymmetric pupils */}
      <circle cx="32" cy="52" r="6" fill="#1e293b" />
      <circle cx="68" cy="52" r="6" fill="#1e293b" />

      {/* Flowing ear curves */}
      <path d="M 18 32 Q 22 20, 32 28" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" />
      <path d="M 68 28 Q 78 20, 82 32" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" />

      {/* Modern beak */}
      <path d="M 50 64 L 48 70 L 52 70 Z" fill="#f59e0b" />
    </svg>
  );

  // Вариант 6: Точечный минимализм
  const LogoDots = ({ className = "w-24 h-24" }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Just two large circles for eyes */}
      <circle cx="35" cy="50" r="15" stroke="#1e293b" strokeWidth="2.5" fill="none" />
      <circle cx="65" cy="50" r="15" stroke="#1e293b" strokeWidth="2.5" fill="none" />

      {/* Solid pupils */}
      <circle cx="35" cy="50" r="8" fill="#1e293b" />
      <circle cx="65" cy="50" r="8" fill="#1e293b" />

      {/* Small ear dots */}
      <circle cx="25" cy="35" r="4" fill="#6366f1" />
      <circle cx="75" cy="35" r="4" fill="#6366f1" />

      {/* Tiny beak */}
      <circle cx="50" cy="65" r="3" fill="#f59e0b" />
    </svg>
  );

  const logos = [
    { name: "Геометрический", component: LogoGeometric, desc: "Чёткие формы, треугольные уши" },
    { name: "Линейный", component: LogoLinear, desc: "Только контуры, воздушный стиль" },
    { name: "Округлый", component: LogoCute, desc: "Мягкий, дружелюбный" },
    { name: "Корпоративный", component: LogoCorporate, desc: "Строгий, шестиугольники" },
    { name: "Модерн", component: LogoModern, desc: "Абстрактный, с градиентами" },
    { name: "Точечный", component: LogoDots, desc: "Ультра-минимализм" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 p-12">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-slate-800 mb-3">Выберите логотип для Specula</h1>
          <p className="text-slate-600 text-lg">6 минималистичных вариантов совы</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {logos.map((logo, index) => {
            const LogoComponent = logo.component;
            return (
              <div
                key={index}
                className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer group"
              >
                <div className="flex justify-center mb-6 p-6 bg-slate-50 rounded-xl group-hover:bg-indigo-50 transition-colors">
                  <LogoComponent className="w-32 h-32" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2 text-center">
                  Вариант {index + 1}: {logo.name}
                </h3>
                <p className="text-sm text-slate-600 text-center">{logo.desc}</p>

                {/* Small preview sizes */}
                <div className="flex justify-center gap-4 mt-6 pt-4 border-t border-slate-100">
                  <div className="text-center">
                    <LogoComponent className="w-10 h-10 mx-auto mb-1" />
                    <span className="text-xs text-slate-400">40px</span>
                  </div>
                  <div className="text-center">
                    <LogoComponent className="w-6 h-6 mx-auto mb-1" />
                    <span className="text-xs text-slate-400">24px</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <p className="text-slate-500 text-sm">
            Все логотипы созданы в SVG формате и полностью масштабируемые
          </p>
        </div>
      </div>
    </div>
  );
}
