package kz.astanait.incubator.llm;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Промпт из resources/prompts/{name}.md: системная часть и шаблон сообщения пользователя.
 * Плейсхолдеры {{name}} подставляются за один проход, поэтому текст студента, содержащий
 * {{...}}, не раскрывается повторно.
 */
public record PromptTemplate(String name, String system, String user) {

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\{(\\w+)}}");

    public String renderSystem(Map<String, String> vars) {
        return render(system, vars);
    }

    public String renderUser(Map<String, String> vars) {
        return render(user, vars);
    }

    static String render(String template, Map<String, String> vars) {
        Matcher m = PLACEHOLDER.matcher(template);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            String value = vars.get(m.group(1));
            if (value == null) {
                throw new IllegalStateException("Для промпта не задана переменная {{" + m.group(1) + "}}");
            }
            m.appendReplacement(out, Matcher.quoteReplacement(value));
        }
        m.appendTail(out);
        return out.toString();
    }
}
