using Toybox.ActivityMonitor;
using Toybox.Application;
using Toybox.Graphics;
using Toybox.Lang;
using Toybox.WatchUi;

// L'écran de l'app : juste pour voir si le dernier envoi a marché.
class RefView extends WatchUi.View {

    function initialize() {
        View.initialize();
    }

    function onUpdate(dc) {
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
        dc.clear();
        var cx = dc.getWidth() / 2;
        var h = dc.getHeight();
        var c = Graphics.TEXT_JUSTIFY_CENTER;

        var info = ActivityMonitor.getInfo();
        var pas = 0;
        if (info.steps != null) { pas = info.steps; }

        var ligne1 = "En attente du 1er envoi";
        var ligne2 = "Garde le cell proche";
        var couleur = Graphics.COLOR_LT_GRAY;
        var brut = Application.Storage.getValue("dernier");
        if (brut != null && brut instanceof Lang.Dictionary) {
            var d = brut as Lang.Dictionary;
            var code = 0;
            var envoyes = 0;
            var heure = "";
            if (d["code"] != null) { code = d["code"] as Lang.Number; }
            if (d["pas"] != null) { envoyes = d["pas"] as Lang.Number; }
            if (d["heure"] != null) { heure = d["heure"] as Lang.String; }
            if (d["ok"] == true) {
                ligne1 = "Envoyé à " + heure;
                ligne2 = envoyes.toString() + " pas";
                couleur = Graphics.COLOR_GREEN;
            } else if (code == 200) {
                ligne1 = "Code refusé";
                ligne2 = "Vérifie Config.mc";
                couleur = Graphics.COLOR_ORANGE;
            } else if (code < 0) {
                ligne1 = "Cell pas joint (" + code.toString() + ")";
                ligne2 = "Essai à " + heure;
                couleur = Graphics.COLOR_ORANGE;
            } else {
                ligne1 = "Erreur " + code.toString();
                ligne2 = "Essai à " + heure;
                couleur = Graphics.COLOR_RED;
            }
        }

        // Les lignes s'empilent selon la hauteur réelle des polices, pour pas se chevaucher d'une montre à l'autre.
        var hPetit = Graphics.getFontHeight(Graphics.FONT_XTINY);
        var hGros = Graphics.getFontHeight(Graphics.FONT_NUMBER_MEDIUM);
        var hMoyen = Graphics.getFontHeight(Graphics.FONT_TINY);
        var total = hPetit + hGros + hPetit + hMoyen + hPetit;
        var y = (h - total) / 2;

        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, y, Graphics.FONT_XTINY, "Remise en forme", c);
        y += hPetit;
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, y, Graphics.FONT_NUMBER_MEDIUM, pas.toString(), c);
        y += hGros;
        dc.drawText(cx, y, Graphics.FONT_XTINY, "pas aujourd'hui", c);
        y += hPetit;
        dc.setColor(couleur, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, y, Graphics.FONT_TINY, ligne1, c);
        y += hMoyen;
        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, y, Graphics.FONT_XTINY, ligne2, c);
    }
}
