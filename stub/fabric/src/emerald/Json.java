package emerald;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Tiny dependency-free JSON reader/writer. */
public final class Json {
    private final String input;
    private int pos;

    private Json(String input) {
        this.input = input;
    }

    public static Object parse(String input) {
        Json parser = new Json(input);
        Object value = parser.value();
        parser.ws();
        return value;
    }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> object(String input) {
        Object value = parse(input);
        if (value instanceof Map) return (Map<String, Object>) value;
        return new LinkedHashMap<>();
    }

    public static String write(Object value) {
        StringBuilder out = new StringBuilder();
        writeValue(out, value);
        return out.toString();
    }

    private static void writeValue(StringBuilder out, Object value) {
        if (value == null) {
            out.append("null");
        } else if (value instanceof String s) {
            out.append('"');
            for (char c : s.toCharArray()) {
                switch (c) {
                    case '"' -> out.append("\\\"");
                    case '\\' -> out.append("\\\\");
                    case '\n' -> out.append("\\n");
                    case '\r' -> out.append("\\r");
                    case '\t' -> out.append("\\t");
                    default -> {
                        if (c < 32) out.append(String.format("\\u%04x", (int) c));
                        else out.append(c);
                    }
                }
            }
            out.append('"');
        } else if (value instanceof Number || value instanceof Boolean) {
            out.append(value);
        } else if (value instanceof Map<?, ?> map) {
            out.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> e : map.entrySet()) {
                if (!first) out.append(',');
                first = false;
                writeValue(out, String.valueOf(e.getKey()));
                out.append(':');
                writeValue(out, e.getValue());
            }
            out.append('}');
        } else if (value instanceof Iterable<?> list) {
            out.append('[');
            boolean first = true;
            for (Object item : list) {
                if (!first) out.append(',');
                first = false;
                writeValue(out, item);
            }
            out.append(']');
        } else {
            writeValue(out, String.valueOf(value));
        }
    }

    private Object value() {
        ws();
        char c = peek();
        return switch (c) {
            case '{' -> obj();
            case '[' -> arr();
            case '"' -> str();
            case 't' -> lit("true", Boolean.TRUE);
            case 'f' -> lit("false", Boolean.FALSE);
            case 'n' -> lit("null", null);
            default -> num();
        };
    }

    private Map<String, Object> obj() {
        Map<String, Object> map = new LinkedHashMap<>();
        expect('{');
        ws();
        if (peek() == '}') { pos++; return map; }
        while (true) {
            ws();
            String key = str();
            ws();
            expect(':');
            map.put(key, value());
            ws();
            char c = next();
            if (c == '}') break;
            if (c != ',') throw new IllegalArgumentException("Expected , or }");
        }
        return map;
    }

    private List<Object> arr() {
        List<Object> list = new ArrayList<>();
        expect('[');
        ws();
        if (peek() == ']') { pos++; return list; }
        while (true) {
            list.add(value());
            ws();
            char c = next();
            if (c == ']') break;
            if (c != ',') throw new IllegalArgumentException("Expected , or ]");
        }
        return list;
    }

    private String str() {
        expect('"');
        StringBuilder out = new StringBuilder();
        while (true) {
            char c = next();
            if (c == '"') break;
            if (c == '\\') {
                char e = next();
                switch (e) {
                    case '"' -> out.append('"');
                    case '\\' -> out.append('\\');
                    case '/' -> out.append('/');
                    case 'b' -> out.append('\b');
                    case 'f' -> out.append('\f');
                    case 'n' -> out.append('\n');
                    case 'r' -> out.append('\r');
                    case 't' -> out.append('\t');
                    case 'u' -> {
                        String hex = input.substring(pos, pos + 4);
                        pos += 4;
                        out.append((char) Integer.parseInt(hex, 16));
                    }
                    default -> throw new IllegalArgumentException("Bad escape");
                }
            } else {
                out.append(c);
            }
        }
        return out.toString();
    }

    private Object num() {
        int start = pos;
        while (pos < input.length() && "-+.eE0123456789".indexOf(input.charAt(pos)) >= 0) pos++;
        String raw = input.substring(start, pos);
        if (raw.contains(".") || raw.contains("e") || raw.contains("E")) return Double.parseDouble(raw);
        return Long.parseLong(raw);
    }

    private Object lit(String lit, Object value) {
        if (!input.startsWith(lit, pos)) throw new IllegalArgumentException("Bad literal");
        pos += lit.length();
        return value;
    }

    private void ws() {
        while (pos < input.length() && Character.isWhitespace(input.charAt(pos))) pos++;
    }

    private char peek() {
        if (pos >= input.length()) return '\0';
        return input.charAt(pos);
    }

    private char next() {
        return input.charAt(pos++);
    }

    private void expect(char c) {
        if (next() != c) throw new IllegalArgumentException("Expected " + c);
    }
}
