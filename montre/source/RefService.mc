using Toybox.ActivityMonitor;
using Toybox.Background;
using Toybox.Communications;
using Toybox.Lang;
using Toybox.System;
using Toybox.Time;
using Toybox.Time.Gregorian;

// Le travail en arrière-plan : lire les pas pis les calories, les envoyer par le Bluetooth du cell.
(:background)
class RefService extends System.ServiceDelegate {

    var pas = 0;
    var heure = "";

    function initialize() {
        ServiceDelegate.initialize();
    }

    function onTemporalEvent() {
        var info = ActivityMonitor.getInfo();
        var cal = 0;
        pas = 0;
        if (info.steps != null) { pas = info.steps; }
        if (info.calories != null) { cal = info.calories; }

        var t = Gregorian.info(Time.now(), Time.FORMAT_SHORT);
        var jour = t.year.format("%04d") + "-" + t.month.format("%02d") + "-" + t.day.format("%02d");
        heure = t.hour.format("%d") + " h " + t.min.format("%02d");

        var corps = {
            "code" => Config.CODE,
            "jour_txt" => jour,
            "pas_n" => pas,
            "cal_n" => cal,
            "min_n" => t.hour * 60 + t.min
        };
        var options = {
            :method => Communications.HTTP_REQUEST_METHOD_POST,
            :headers => {
                "Content-Type" => Communications.REQUEST_CONTENT_TYPE_JSON,
                "apikey" => Config.CLE
            },
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        };
        Communications.makeWebRequest(Config.ADRESSE, corps, options, method(:recu));
    }

    // Réponse du service : 200 avec ok = vrai quand c'est enregistré.
    function recu(code as Lang.Number, data as Lang.Dictionary or Lang.String or Null) as Void {
        var ok = false;
        if (code == 200 && data != null && data instanceof Lang.Dictionary) {
            var rep = data as Lang.Dictionary;
            if (rep["ok"] == true) { ok = true; }
        }
        Background.exit({ "code" => code, "ok" => ok, "pas" => pas, "heure" => heure });
    }
}
