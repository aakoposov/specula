import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { Logo } from "../components/Logo";

export function LandingPage() {
  const navigate = useNavigate();
  const [typedText, setTypedText] = useState("");
  const [currentPrice, setCurrentPrice] = useState(0);
  const searchText = "Беспроводные наушники";

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      if (currentIndex <= searchText.length) {
        setTypedText(searchText.slice(0, currentIndex));
        currentIndex++;
      } else {
        setTimeout(() => {
          currentIndex = 0;
          setTypedText("");
        }, 2000);
      }
    }, 150);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const targetPrices = [1299, 1450, 1199, 1350, 1249];
    let currentIdx = 0;

    const interval = setInterval(() => {
      setCurrentPrice(targetPrices[currentIdx]);
      currentIdx = (currentIdx + 1) % targetPrices.length;
    }, 800);

    return () => clearInterval(interval);
  }, []);

  const fadeInUp = {
    initial: { opacity: 0, y: 40 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-100px" },
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-xl border-b border-slate-200 z-50 safe-top">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 md:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 md:gap-3 min-w-0">
            <Logo className="w-8 h-8 md:w-10 md:h-10 flex-shrink-0" />
            <span className="text-xl md:text-2xl font-bold tracking-tight text-slate-800">Specula</span>
          </div>
          <div className="flex gap-2 md:gap-3 flex-shrink-0">
            <button
              onClick={() => navigate("/login")}
              className="px-3 md:px-5 py-2 md:py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-slate-700 text-sm md:text-base"
            >
              Войти
            </button>
            <button
              onClick={() => navigate("/register")}
              className="px-3 md:px-5 py-2 md:py-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium text-sm md:text-base whitespace-nowrap"
            >
              <span className="hidden sm:inline">Зарегистрироваться</span>
              <span className="sm:hidden">Регистрация</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 md:pt-32 pb-12 md:pb-24 px-4 md:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-8 md:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4 md:mb-6">
              <span className="text-slate-800">Умный анализ цен.</span>
              <br />
              <span className="text-indigo-600">Просто введите название товара</span>
              <br />
              <span className="text-slate-500">— остальное сделаем мы</span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-50 to-purple-50 p-4 md:p-8 shadow-xl">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1616261167032-b16d2df8333b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGdyb3d0aCUyMGNoYXJ0JTIwcHJvZml0JTIwdmlzdWFsaXphdGlvbnxlbnwxfHx8fDE3NzYxMDcwNDF8MA&ixlib=rb-4.1.0&q=80&w=1080"
                alt="График роста прибыли"
                className="w-full h-full object-cover rounded-xl opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent"></div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works Title */}
      <section className="py-10 md:py-16 px-4 md:px-6">
        <motion.div
          {...fadeInUp}
          className="max-w-7xl mx-auto text-center"
        >
          <h2 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-slate-800 mb-4">
            Как это работает?
          </h2>
          <div className="w-24 md:w-32 h-1.5 bg-gradient-to-r from-transparent via-indigo-600 to-transparent mx-auto"></div>
        </motion.div>
      </section>

      {/* Steps Section */}
      <section className="py-10 md:py-16 px-4 md:px-6">
        <div className="max-w-7xl mx-auto space-y-16 md:space-y-32">
          {/* Step 1 */}
          <motion.div
            {...fadeInUp}
            className="grid lg:grid-cols-2 gap-8 md:gap-16 items-center"
          >
            <div>
              <div className="inline-block px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 mb-4 md:mb-6">
                <span className="text-indigo-600 font-bold">Шаг 1</span>
              </div>
              <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 md:mb-4 text-slate-800">
                Введите название товара
              </h3>
              <p className="text-base md:text-xl text-slate-600 leading-relaxed">
                Просто напишите, что вы производите — и Specula начнёт работу.
              </p>
            </div>
            <div className="relative">
              <div className="bg-white rounded-2xl p-4 md:p-8 border border-slate-200 shadow-lg">
                <div className="relative">
                  <input
                    type="text"
                    value={typedText}
                    readOnly
                    placeholder="Поиск товара..."
                    className="w-full bg-slate-50 text-slate-800 px-4 md:px-6 py-3 md:py-4 rounded-xl border border-slate-200 text-base md:text-lg focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <motion.div
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="absolute right-6 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-indigo-600"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Step 2 */}
          <motion.div
            {...fadeInUp}
            className="grid lg:grid-cols-2 gap-8 md:gap-16 items-center"
          >
            <div className="order-2 lg:order-1 relative">
              <div className="bg-white rounded-2xl p-4 md:p-8 border border-slate-200 shadow-lg overflow-hidden">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1529078155058-5d716f45d604?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYXRhJTIwYW5hbHlzaXMlMjBudW1iZXJzJTIwc3RhdGlzdGljc3xlbnwxfHx8fDE3NzYxMDcwNDJ8MA&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="Анализ данных"
                  className="w-full h-56 md:h-72 object-cover rounded-xl opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white to-transparent"></div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <div className="inline-block px-4 py-2 rounded-full bg-emerald-50 border border-emerald-100 mb-4 md:mb-6">
                <span className="text-emerald-600 font-bold">Шаг 2</span>
              </div>
              <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 md:mb-4 text-slate-800">
                Анализ рынка в реальном времени
              </h3>
              <p className="text-base md:text-xl text-slate-600 leading-relaxed">
                Платформа автоматически собирает данные с Яндекс Маркета и Wildberries — двух крупнейших маркетплейсов России.
              </p>
            </div>
          </motion.div>

          {/* Step 3 */}
          <motion.div
            {...fadeInUp}
            className="grid lg:grid-cols-2 gap-8 md:gap-16 items-center"
          >
            <div>
              <div className="inline-block px-4 py-2 rounded-full bg-purple-50 border border-purple-100 mb-4 md:mb-6">
                <span className="text-purple-600 font-bold">Шаг 3</span>
              </div>
              <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 md:mb-4 text-slate-800">
                Получите оптимальную цену
              </h3>
              <p className="text-base md:text-xl text-slate-600 leading-relaxed">
                На основе анализа вы получаете рекомендацию по цене, которая выгодна и вам, и вашим покупателям.
              </p>
            </div>
            <div className="relative">
              <div className="bg-white rounded-2xl p-6 md:p-12 border border-slate-200 shadow-lg text-center">
                <div className="text-xs md:text-sm text-slate-500 mb-2 uppercase tracking-wider">Рекомендованная цена</div>
                <motion.div
                  key={currentPrice}
                  initial={{ scale: 1.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  className="text-4xl md:text-6xl lg:text-7xl font-bold text-indigo-600 mb-2"
                >
                  {currentPrice} ₽
                </motion.div>
                <div className="text-sm text-emerald-600">+12% к прибыли</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Advantages Section */}
      <section className="py-16 md:py-24 px-4 md:px-6 mt-8 md:mt-16 bg-slate-50">
        <motion.div
          {...fadeInUp}
          className="max-w-7xl mx-auto"
        >
          <h2 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-center mb-4 md:mb-6 text-slate-800">
            Наши преимущества
          </h2>
          <div className="w-24 md:w-32 h-1.5 bg-gradient-to-r from-transparent via-indigo-600 to-transparent mx-auto mb-10 md:mb-20"></div>

          <div className="grid md:grid-cols-3 gap-6 md:gap-8">
            <motion.div
              {...fadeInUp}
              transition={{ delay: 0.1 }}
              className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-lg hover:shadow-xl transition-all duration-500 group"
            >
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform duration-500">
                <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-xl md:text-2xl font-bold mb-3 md:mb-4 text-slate-800">Мгновенный результат</h3>
              <p className="text-slate-600 leading-relaxed">
                Никакого ручного мониторинга. Данные собираются и анализируются автоматически за считанные секунды.
              </p>
            </motion.div>

            <motion.div
              {...fadeInUp}
              transition={{ delay: 0.2 }}
              className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-lg hover:shadow-xl transition-all duration-500 group"
            >
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform duration-500">
                <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-xl md:text-2xl font-bold mb-3 md:mb-4 text-slate-800">Реальные данные с топовых площадок</h3>
              <p className="text-slate-600 leading-relaxed">
                Мы работаем с Яндекс Маркетом и Wildberries — платформами, которым доверяют миллионы покупателей по всей России.
              </p>
            </motion.div>

            <motion.div
              {...fadeInUp}
              transition={{ delay: 0.3 }}
              className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-lg hover:shadow-xl transition-all duration-500 group"
            >
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-purple-50 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform duration-500">
                <svg className="w-8 h-8 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 className="text-xl md:text-2xl font-bold mb-3 md:mb-4 text-slate-800">Точный прогноз цены</h3>
              <p className="text-slate-600 leading-relaxed">
                Алгоритм Specula учитывает рыночные тенденции и конкурентную среду, чтобы предложить цену, которая работает.
              </p>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 md:py-12 px-4 md:px-6 safe-bottom">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo className="w-8 h-8" />
            <span className="text-xl font-bold text-slate-800">Specula</span>
          </div>
          <p className="text-slate-500 text-sm md:text-base text-center">© 2026 Specula. Все права защищены.</p>
        </div>
      </footer>
    </div>
  );
}
