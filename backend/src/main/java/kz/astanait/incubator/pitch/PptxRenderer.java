package kz.astanait.incubator.pitch;

import java.awt.Color;
import java.awt.Dimension;
import java.awt.geom.Rectangle2D;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;

import org.apache.poi.sl.usermodel.Placeholder;
import org.apache.poi.sl.usermodel.ShapeType;
import org.apache.poi.sl.usermodel.TextParagraph.TextAlign;
import org.apache.poi.sl.usermodel.VerticalAlignment;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFAutoShape;
import org.apache.poi.xslf.usermodel.XSLFNotes;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.apache.poi.xslf.usermodel.XSLFTextBox;
import org.apache.poi.xslf.usermodel.XSLFTextParagraph;
import org.apache.poi.xslf.usermodel.XSLFTextRun;
import org.apache.poi.xslf.usermodel.XSLFTextShape;
import org.springframework.stereotype.Component;

/**
 * PPTX 16:9 (960x540 pt) кодом через Apache POI XSLF, без внешнего шаблона. Цвета и шрифты из
 * DESIGN/style-guide.md: заголовки Onest, текст Inter. Вёрстка фиксирована; модель влияет только на текст.
 * Если шрифтов нет на компьютере зрителя, PowerPoint подставит похожие.
 */
@Component
public class PptxRenderer {

    public static final String AI_LABEL = "Сгенерировано ИИ, требует проверки";

    private static final int WIDTH = 960;
    private static final int HEIGHT = 540;
    private static final String HEADING_FONT = "Onest";
    private static final String TEXT_FONT = "Inter";
    private static final Color TEXT = new Color(0x14213A);
    private static final Color MUTED = new Color(0x5A6A85);
    private static final Color BORDER = new Color(0xDFE6F0);
    private static final Color BLUE = new Color(0x1F4FA8);
    private static final Color DARK_BLUE = new Color(0x142F66);
    private static final Color LIGHT_BLUE = new Color(0xE5EDFA);
    private static final Color AMBER = new Color(0xF2A33A);

    public byte[] render(List<Slide> slides) {
        if (slides.isEmpty()) {
            throw new IllegalArgumentException("Нет слайдов для презентации");
        }
        try (XMLSlideShow ppt = new XMLSlideShow(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ppt.setPageSize(new Dimension(WIDTH, HEIGHT));
            for (int i = 0; i < slides.size(); i++) {
                XSLFSlide slide = ppt.createSlide();
                if (i == 0) {
                    titleSlide(slide, slides.get(i));
                } else {
                    contentSlide(slide, slides.get(i), i + 1, slides.size());
                }
                notes(ppt, slide, slides.get(i).notes());
            }
            ppt.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Не удалось собрать PPTX", e);
        }
    }

    private static void titleSlide(XSLFSlide slide, Slide content) {
        rect(slide, 0, 0, WIDTH, HEIGHT, DARK_BLUE);
        rect(slide, 64, 176, 72, 6, AMBER);

        XSLFTextBox title = textBox(slide, 64, 196, 832, 140, VerticalAlignment.TOP);
        run(title.addNewTextParagraph(), content.title(), HEADING_FONT, 40, Color.WHITE, true);

        XSLFTextBox subtitle = textBox(slide, 64, 344, 832, 120, VerticalAlignment.TOP);
        for (String line : content.bullets()) {
            XSLFTextParagraph p = subtitle.addNewTextParagraph();
            p.setSpaceAfter(-6.0);
            run(p, line, TEXT_FONT, 20, LIGHT_BLUE, false);
        }

        XSLFTextBox footer = textBox(slide, 64, 492, 600, 24, VerticalAlignment.BOTTOM);
        run(footer.addNewTextParagraph(), AI_LABEL, TEXT_FONT, 11, LIGHT_BLUE, false);
    }

    private static void contentSlide(XSLFSlide slide, Slide content, int number, int total) {
        rect(slide, 0, 0, 10, HEIGHT, BLUE);

        XSLFTextBox title = textBox(slide, 48, 32, 864, 72, VerticalAlignment.BOTTOM);
        run(title.addNewTextParagraph(), content.title(), HEADING_FONT, 30, DARK_BLUE, true);
        rect(slide, 48, 112, 56, 4, AMBER);

        double size = bulletFontSize(content.bullets());
        XSLFTextBox body = textBox(slide, 48, 136, 864, 336, VerticalAlignment.TOP);
        for (String bullet : content.bullets()) {
            XSLFTextParagraph p = body.addNewTextParagraph();
            p.setBullet(true);
            p.setBulletCharacter("•");
            p.setBulletFontColor(BLUE);
            p.setLeftMargin(24.0);
            p.setIndent(-24.0);
            p.setSpaceAfter(-10.0);
            run(p, bullet, TEXT_FONT, size, TEXT, false);
        }

        rect(slide, 48, 488, 864, 1, BORDER);
        XSLFTextBox footer = textBox(slide, 48, 496, 640, 22, VerticalAlignment.TOP);
        run(footer.addNewTextParagraph(), AI_LABEL, TEXT_FONT, 11, MUTED, false);
        XSLFTextBox page = textBox(slide, 712, 496, 200, 22, VerticalAlignment.TOP);
        XSLFTextParagraph pageParagraph = page.addNewTextParagraph();
        pageParagraph.setTextAlign(TextAlign.RIGHT);
        run(pageParagraph, number + " / " + total, TEXT_FONT, 11, MUTED, false);
    }

    /** Чем больше текста, тем мельче шрифт, чтобы пункты помещались в область слайда. */
    static double bulletFontSize(List<String> bullets) {
        int chars = bullets.stream().mapToInt(String::length).sum() + bullets.size() * 20;
        if (chars <= 260) {
            return 22;
        }
        if (chars <= 420) {
            return 20;
        }
        if (chars <= 580) {
            return 18;
        }
        return 16;
    }

    private static void notes(XMLSlideShow ppt, XSLFSlide slide, String text) {
        if (text == null || text.isBlank()) {
            return;
        }
        XSLFNotes notes = ppt.getNotesSlide(slide);
        for (XSLFTextShape shape : notes.getPlaceholders()) {
            if (shape.getTextType() == Placeholder.BODY) {
                shape.setText(text);
                return;
            }
        }
    }

    private static void rect(XSLFSlide slide, double x, double y, double w, double h, Color fill) {
        XSLFAutoShape shape = slide.createAutoShape();
        shape.setShapeType(ShapeType.RECT);
        shape.setAnchor(new Rectangle2D.Double(x, y, w, h));
        shape.setFillColor(fill);
        shape.setLineColor(null);
    }

    private static XSLFTextBox textBox(XSLFSlide slide, double x, double y, double w, double h,
                                       VerticalAlignment align) {
        XSLFTextBox box = slide.createTextBox();
        box.setAnchor(new Rectangle2D.Double(x, y, w, h));
        box.setWordWrap(true);
        box.setVerticalAlignment(align);
        box.setLeftInset(0);
        box.setRightInset(0);
        box.setTopInset(0);
        box.setBottomInset(0);
        box.clearText();
        return box;
    }

    private static void run(XSLFTextParagraph p, String text, String font, double size, Color color, boolean bold) {
        XSLFTextRun r = p.addNewTextRun();
        r.setText(text);
        r.setFontFamily(font);
        r.setFontSize(size);
        r.setFontColor(color);
        r.setBold(bold);
    }
}
