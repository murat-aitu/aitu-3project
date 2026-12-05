package kz.astanait.incubator.pitch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.llm.InvalidModelOutputException;
import kz.astanait.incubator.project.Direction;
import kz.astanait.incubator.project.ProjectSnapshot;
import kz.astanait.incubator.project.Stage;
import org.apache.poi.sl.usermodel.Placeholder;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFShape;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.apache.poi.xslf.usermodel.XSLFTextShape;
import org.junit.jupiter.api.Test;

/** Unit: проверка слайдов от модели, шаблон без модели и сборка PPTX. */
class PitchSlidesTest {

    private final ObjectMapper json = new ObjectMapper();
    private final PitchResultParser parser = new PitchResultParser(json);
    private final List<Slide> template = PitchTemplate.build(PitchTemplate.Facts.of(snapshot()));

    @Test
    void templateHasVentureStructureAndPassesValidation() throws Exception {
        assertThat(template).extracting(Slide::title).containsExactly("StudyBuddy", "Проблема", "Решение", "Рынок",
                "Бизнес-модель", "Конкуренты", "Команда", "Стадия и план", "Запрос");
        assertThat(template.get(6).bullets()).containsExactly("Алия Нурланова — Лидер", "Арман Касымов");
        assertThat(template.get(5).bullets()).containsExactly("[уточнить: 3–5 конкурентов и чем проект лучше]");

        List<Slide> parsed = parser.parse(json.writeValueAsString(Map.of("slides", template)));
        assertThat(parsed).isEqualTo(template);
    }

    @Test
    void parserAcceptsFencedJsonAndTrimsLongText() throws Exception {
        List<Slide> slides = new ArrayList<>(template);
        slides.set(1, new Slide("Т".repeat(200), List.of("  пункт  ", " "), null));
        String raw = "Готово!\n```json\n" + json.writeValueAsString(Map.of("slides", slides)) + "\n```";

        List<Slide> parsed = parser.parse(raw);

        assertThat(parsed.get(1).title()).hasSize(120).endsWith("…");
        assertThat(parsed.get(1).bullets()).containsExactly("пункт");
        assertThat(parsed.get(1).notes()).isEmpty();
    }

    @Test
    void parserRejectsWrongStructure() throws Exception {
        assertThatThrownBy(() -> parser.parse(json.writeValueAsString(Map.of("slides", template.subList(0, 7)))))
                .isInstanceOf(InvalidModelOutputException.class)
                .hasMessageContaining("получено 7");
        List<Slide> eleven = new ArrayList<>(template);
        eleven.add(template.get(1));
        eleven.add(template.get(2));
        assertThatThrownBy(() -> parser.parse(json.writeValueAsString(Map.of("slides", eleven))))
                .hasMessageContaining("получено 11");

        String noTitle = json.writeValueAsString(Map.of("slides", template))
                .replace("\"title\":\"Рынок\"", "\"title\":\"\"");
        assertThatThrownBy(() -> parser.parse(noTitle)).hasMessageContaining("у слайда 4 нет заголовка");

        List<Slide> tooManyBullets = new ArrayList<>(template);
        tooManyBullets.set(2, new Slide("Решение", List.of("1", "2", "3", "4", "5", "6", "7"), ""));
        assertThatThrownBy(() -> parser.parse(json.writeValueAsString(Map.of("slides", tooManyBullets))))
                .hasMessageContaining("от 1 до 6 пунктов, получено 7");

        assertThatThrownBy(() -> parser.parse("Не могу сделать презентацию."))
                .isInstanceOf(InvalidModelOutputException.class);
    }

    @Test
    void teamNamesReplaceRolesOnTeamSlide() {
        List<Slide> fromModel = PitchTemplate.build(new PitchTemplate.Facts("StudyBuddy", Stage.IDEA, "", "", "", "",
                "", List.of("Лидер", "роль не указана")));
        List<Slide> enriched = PitchTemplate.withTeam(fromModel, PitchTemplate.teamLines(snapshot()));
        assertThat(enriched.get(6).bullets()).containsExactly("Алия Нурланова — Лидер", "Арман Касымов");
        assertThat(enriched.get(6).notes()).isEqualTo(fromModel.get(6).notes());
    }

    @Test
    void rendersValidWidescreenPptxWithFooterNumbersAndNotes() throws Exception {
        byte[] bytes = new PptxRenderer().render(template);

        try (XMLSlideShow ppt = new XMLSlideShow(new ByteArrayInputStream(bytes))) {
            assertThat(ppt.getPageSize().getWidth()).isEqualTo(960);
            assertThat(ppt.getPageSize().getHeight()).isEqualTo(540);
            List<XSLFSlide> slides = ppt.getSlides();
            assertThat(slides).hasSize(9);
            assertThat(text(slides.get(0))).contains("StudyBuddy").contains(PptxRenderer.AI_LABEL);
            assertThat(text(slides.get(1))).contains("Проблема").contains(PptxRenderer.AI_LABEL).contains("2 / 9");
            assertThat(text(slides.get(8))).contains("Запрос").contains("9 / 9");
            assertThat(notes(slides.get(1))).isEqualTo(template.get(1).notes());
        }
    }

    @Test
    void fontShrinksForLongSlides() {
        assertThat(PptxRenderer.bulletFontSize(List.of("Коротко"))).isEqualTo(22);
        assertThat(PptxRenderer.bulletFontSize(List.of("а".repeat(150), "б".repeat(150), "в".repeat(150))))
                .isEqualTo(18);
        assertThatThrownBy(() -> new PptxRenderer().render(List.of())).isInstanceOf(IllegalArgumentException.class);
    }

    private static String text(XSLFSlide slide) {
        StringBuilder text = new StringBuilder();
        for (XSLFShape shape : slide.getShapes()) {
            if (shape instanceof XSLFTextShape t) {
                text.append(t.getText()).append('\n');
            }
        }
        return text.toString();
    }

    private static String notes(XSLFSlide slide) {
        for (XSLFTextShape shape : slide.getNotes().getPlaceholders()) {
            if (shape.getTextType() == Placeholder.BODY) {
                return shape.getText();
            }
        }
        return null;
    }

    private static ProjectSnapshot snapshot() {
        return new ProjectSnapshot(UUID.randomUUID(), 1, "StudyBuddy", Direction.EDUCATION, Stage.VALIDATION,
                "Студенты тратят часы на поиск материалов. Конспекты разбросаны по чатам.",
                "Бот собирает конспекты и строит план повторения.", "Студенты вузов Казахстана.",
                "Подписка 990 тенге в месяц.", "",
                List.of(new ProjectSnapshot.Member("Алия Нурланова", "Лидер"),
                        new ProjectSnapshot.Member("Арман Касымов", "")),
                false, "Школа IT");
    }
}
