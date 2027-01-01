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

        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 18 / 100, Graphics.FONT_XTINY, "Remise en forme", c);
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 30 / 100, Graphics.FONT_NUMBER_MEDIUM, pas.toString(), c);
        dc.drawText(cx, h * 52 / 100, Graphics.FONT_XTINY, "pas aujourd'hui", c);
        dc.setColor(couleur, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 64 / 100, Graphics.FONT_TINY, ligne1, c);
        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 75 / 100, Graphics.FONT_XTINY, ligne2, c);
    }
}
