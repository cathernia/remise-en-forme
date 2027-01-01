using Toybox.ActivityMonitor;
using Toybox.Application;
using Toybox.Graphics;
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
        var d = Application.Storage.getValue("dernier");
        if (d != null) {
            if (d["ok"] == true) {
                ligne1 = "Envoyé à " + d["heure"];
                ligne2 = d["pas"].toString() + " pas";
                couleur = Graphics.COLOR_GREEN;
            } else if (d["code"] == 200) {
                ligne1 = "Code refusé";
                ligne2 = "Vérifie Config.mc";
                couleur = Graphics.COLOR_ORANGE;
            } else if (d["code"] < 0) {
                ligne1 = "Cell pas joint (" + d["code"].toString() + ")";
                ligne2 = "Essai à " + d["heure"];
                couleur = Graphics.COLOR_ORANGE;
            } else {
                ligne1 = "Erreur " + d["code"].toString();
                ligne2 = "Essai à " + d["heure"];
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
