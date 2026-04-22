# Диаграммы к ВКР «Веб-платформа Specula»

Папка содержит исходники всех диаграмм в формате PlantUML (`.puml`).
Рядом лежит `LINKS.md` — для каждой диаграммы там уже сформированы онлайн-ссылки
на PNG/SVG и встроенный редактор PlantUML, так что превью открывается одним кликом.

## Соответствие диаграмм разделам диплома

| Файл | Тип | Куда вставлять в диплом |
|------|-----|-------------------------|
| `use_case.puml` | UML Use Case | §2.5 «Пользовательские сценарии» |
| `class_diagram.puml` | UML Class | §2.4 «Модели данных и интерфейсы» |
| `sequence_price.puml` | UML Sequence | §3.5 «Алгоритм интегральной рекомендации» |
| `component_diagram.puml` | UML Component | §2.3 «Архитектура системы» |
| `deployment.puml` | UML Deployment | §2.3 «Архитектура системы» |
| `state_parser.puml` | UML State Machine | §3.1 «Подсистема парсинга» |
| `activity_as_is.puml` | Activity (BPMN-like) | §1.2 «Бизнес-процесс AS-IS» |
| `activity_to_be.puml` | Activity (BPMN-like) | §1.2 «Бизнес-процесс TO-BE» |
| `activity_parser.puml` | Activity | §3.1 «Подсистема парсинга» |
| `recommendation_formula.puml` | Activity | §3.5 «Алгоритм интегральной рекомендации» |
| `er_diagram.puml` | ER | §2.4 «Модели данных» |

## Как отрендерить

### 1. Самый быстрый способ — через онлайн-сервер

Открыть `LINKS.md` и кликнуть по ссылке PNG рядом с нужной диаграммой.
Изображение можно сохранить правой кнопкой («Сохранить как…») и сразу
вставить в Word.

### 2. Локально через Java

```bash
# один раз скачать
curl -L -o plantuml.jar https://github.com/plantuml/plantuml/releases/latest/download/plantuml.jar

# отрендерить все диаграммы в PNG 300 dpi
java -jar plantuml.jar -tpng -SdpiScale=2 *.puml

# или в SVG (масштабируется в Word без потерь)
java -jar plantuml.jar -tsvg *.puml
```

### 3. Через IDE

* **IntelliJ IDEA / WebStorm** — установить плагин *PlantUML Integration*,
  открыть `.puml`, нажать Export.
* **VS Code** — расширение *PlantUML* (Alt+D — превью, далее Export).

## Рекомендации по вставке в Word

1. Используйте **SVG** или PNG в разрешении 300 dpi — на печати они останутся
   чёткими.
2. Подпись к рисунку ставится **под** диаграммой, по центру, курсивом:
   `Рис. 2.1 — Диаграмма вариантов использования веб-платформы Specula`.
3. В тексте первой ссылки на рисунок пишется `(см. рис. 2.1)`, повторные —
   `(см. выше, рис. 2.1)`.
4. Нумерация рисунков внутри каждой главы — двухуровневая: глава.номер.
   Для главы 1 — 1.1, 1.2; для главы 2 — 2.1, 2.2 и так далее.

## Предложение последовательности рисунков

Если следовать логике текста диплома, рисунки ложатся так:

* 1.1 — `activity_as_is.puml`
* 1.2 — `activity_to_be.puml`
* 2.1 — `component_diagram.puml`
* 2.2 — `deployment.puml`
* 2.3 — `class_diagram.puml`
* 2.4 — `er_diagram.puml`
* 2.5 — `use_case.puml`
* 3.1 — `activity_parser.puml`
* 3.2 — `state_parser.puml`
* 3.3 — `recommendation_formula.puml`
* 3.4 — `sequence_price.puml`

Итого 11 диаграмм — более чем достаточно для проектной ВКР
по направлению «Бизнес-информатика».
