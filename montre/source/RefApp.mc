using Toybox.Application;
using Toybox.Background;
using Toybox.Time;
using Toybox.WatchUi;

// L'app : à sa première ouverture, elle programme l'envoi en arrière-plan. Ensuite, ça roule tout seul.
(:background)
class RefApp extends Application.AppBase {

    function initialize() {
        AppBase.initialize();
    }

    function onStart(state) {
    }

    function onStop(state) {
    }

    function getInitialView() {
        Background.registerForTemporalEvent(new Time.Duration(Config.MINUTES * 60));
        return [ new RefView() ];
    }

    function getServiceDelegate() {
        return [ new RefService() ];
    }

    // Le résultat du dernier envoi, gardé pour l'écran de l'app.
    function onBackgroundData(data) {
        Application.Storage.setValue("dernier", data);
        WatchUi.requestUpdate();
    }
}
