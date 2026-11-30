package com.boli.enums;

public enum ProductUnit {
    KG("kg", "Kilogram"),
    G("g", "Gram"),
    LITRE("litre", "Litre"),
    ML("ml", "Millilitre"),
    PIECE("piece", "Piece"),
    PACKET("packet", "Packet"),
    BOX("box", "Box"),
    BOTTLE("bottle", "Bottle"),
    DOZEN("dozen", "Dozen");

    private final String code;
    private final String displayName;

    ProductUnit(String code, String displayName) {
        this.code = code;
        this.displayName = displayName;
    }

    public String getCode() {
        return code;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static ProductUnit fromString(String text) {
        if (text == null || text.trim().isEmpty()) {
            return PIECE;
        }
        String clean = text.trim().toLowerCase();
        switch (clean) {
            case "kg":
            case "kilo":
            case "kilos":
            case "kilogram":
            case "kilograms":
            case "किलो":
            case "किग्रा":
                return KG;
            case "g":
            case "gm":
            case "gram":
            case "grams":
            case "ग्राम":
            case "ग्रॅम":
                return G;
            case "l":
            case "ltr":
            case "liter":
            case "litre":
            case "litres":
            case "लीटर":
            case "लिटर":
                return LITRE;
            case "ml":
            case "milli":
            case "millilitre":
            case "मिली":
                return ML;
            case "pkt":
            case "packet":
            case "packets":
            case "pack":
            case "packs":
            case "पैकेट":
            case "पॅकेट":
                return PACKET;
            case "box":
            case "boxes":
            case "डिब्बा":
            case "पेटी":
                return BOX;
            case "bottle":
            case "bottles":
            case "बोतल":
            case "बाटली":
                return BOTTLE;
            case "dozen":
            case "dozens":
            case "दर्जन":
            case "डझन":
                return DOZEN;
            case "pc":
            case "pcs":
            case "piece":
            case "pieces":
            case "नग":
            case "पीस":
            default:
                return PIECE;
        }
    }
}
