package kz.astanait.incubator.pitch;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import kz.astanait.incubator.project.ProjectSnapshot;
import kz.astanait.incubator.project.Stage;

/**
 * Питч по шаблону из полей проекта, без модели: запасной вариант при недоступности модели
 * (pitch.fallback-on-error) и ответ заглушки FakeLlmClient. Структура та же, что в промпте pitch-v1.
 */
public final class PitchTemplate {

    private static final int MAX_BULLETS = 4;
    private static final int BULLET_LIMIT = 140;
    private static final int MAX_TEAM_LINES = 6;

    private PitchTemplate() {
    }

    /** Факты проекта для шаблона. team — строки для слайда «Команда». */
    public record Facts(String title, Stage stage, String problem, String solution, String market,
                        String businessModel, String competitors, List<String> team) {

        public static Facts of(ProjectSnapshot s) {
            return new Facts(s.title(), s.stage(), s.problem(), s.solution(), s.market(), s.businessModel(),
                    s.competitors(), teamLines(s));
        }
    }

    public static List<Slide> build(Facts f) {
        List<Slide> slides = new ArrayList<>();
        slides.add(new Slide(f.title(), List.of("Студенческий проект · стадия «" + stageName(f.stage()) + "»"),
                "Представьтесь и одной фразой скажите, какую проблему решает проект."));
        slides.add(new Slide("Проблема", points(f.problem(), "кто сталкивается с проблемой и насколько она массовая"),
                "Расскажите о проблеме на примере конкретного человека из целевой аудитории."));
        slides.add(new Slide("Решение", points(f.solution(), "что делает продукт"),
                "Покажите, как продукт решает проблему; если есть прототип, продемонстрируйте его."));
        slides.add(new Slide("Рынок", points(f.market(), "сегмент и размер рынка"),
                "Назовите целевой сегмент и оцените его размер."));
        slides.add(new Slide("Бизнес-модель", points(f.businessModel(), "кто платит, сколько и за что"),
                "Объясните, кто платит и почему готов платить."));
        slides.add(new Slide("Конкуренты", points(f.competitors(), "3–5 конкурентов и чем проект лучше"),
                "Сравните проект с альтернативами, которыми аудитория пользуется сейчас."));
        slides.add(new Slide("Команда", f.team().isEmpty() ? List.of("[уточнить: состав команды и роли]") : f.team(),
                "Расскажите, почему именно эта команда сможет довести проект до результата."));
        slides.add(new Slide("Стадия и план", plan(f.stage()),
                "Скажите, что уже сделано, и назовите ближайшие шаги со сроками."));
        slides.add(new Slide("Запрос", List.of(
                "Менторская поддержка инкубатора университета",
                "Площадка для пилота с первыми пользователями",
                "[уточнить: сумма и на что она будет потрачена]"),
                "Чётко скажите, что команда просит и какой результат это даст."));
        return slides;
    }

    /** Подставляет имена и роли команды на слайд «Команда» (модель видит только роли). */
    public static List<Slide> withTeam(List<Slide> slides, List<String> team) {
        if (team.isEmpty()) {
            return slides;
        }
        List<Slide> result = new ArrayList<>(slides);
        for (int i = 0; i < result.size(); i++) {
            Slide s = result.get(i);
            if (s.title().toLowerCase(Locale.ROOT).contains("команд")) {
                result.set(i, new Slide(s.title(), team, s.notes()));
                break;
            }
        }
        return List.copyOf(result);
    }

    public static List<String> teamLines(ProjectSnapshot s) {
        List<String> lines = s.team().stream()
                .map(m -> m.roleInTeam() == null || m.roleInTeam().isBlank()
                        ? m.fullName()
                        : m.fullName() + " — " + m.roleInTeam())
                .toList();
        if (lines.size() <= MAX_TEAM_LINES) {
            return lines;
        }
        List<String> head = new ArrayList<>(lines.subList(0, MAX_TEAM_LINES - 1));
        head.add("и ещё " + (lines.size() - head.size()) + " участника(ов)");
        return head;
    }

    private static List<String> points(String text, String missing) {
        List<String> result = new ArrayList<>();
        if (text != null) {
            for (String sentence : text.strip().split("(?<=[.!?])\\s+")) {
                String s = sentence.strip();
                if (!s.isEmpty()) {
                    result.add(shorten(s));
                }
                if (result.size() == MAX_BULLETS) {
                    break;
                }
            }
        }
        return result.isEmpty() ? List.of("[уточнить: " + missing + "]") : result;
    }

    private static List<String> plan(Stage stage) {
        List<String> plan = new ArrayList<>();
        plan.add("Текущая стадия: " + stageName(stage));
        switch (stage == null ? Stage.IDEA : stage) {
            case IDEA -> {
                plan.add("Проверить проблему интервью с целевой аудиторией");
                plan.add("Собрать прототип и показать первым пользователям");
            }
            case VALIDATION -> {
                plan.add("Подтвердить спрос на прототипе и собрать метрики");
                plan.add("Сформулировать требования к MVP");
            }
            case MVP -> {
                plan.add("Запустить пилот и измерить удержание");
                plan.add("Проверить готовность платить");
            }
            case PITCH -> {
                plan.add("Подготовиться к акселератору или конкурсу");
                plan.add("Найти первых платящих клиентов");
            }
        }
        return plan;
    }

    private static String stageName(Stage stage) {
        return switch (stage == null ? Stage.IDEA : stage) {
            case IDEA -> "Идея";
            case VALIDATION -> "Валидация";
            case MVP -> "MVP";
            case PITCH -> "Питч";
        };
    }

    private static String shorten(String s) {
        if (s.length() <= BULLET_LIMIT) {
            return s;
        }
        int cut = s.lastIndexOf(' ', BULLET_LIMIT - 1);
        return s.substring(0, cut > 40 ? cut : BULLET_LIMIT - 1).strip() + "…";
    }
}
