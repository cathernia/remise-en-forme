// Les trois réglages de la mini-app. Seul CODE est à changer.
(:background)
module Config {
    // Ton code de montre : dans l'app, Réglages > Montre Garmin > « Créer mon code ».
    // Garde les guillemets. Ne mets pas ce code ailleurs que dans ce fichier, sur ton ordi.
    const CODE = "COLLE-TON-CODE";

    // Adresse pis clé publique du service de synchro (les mêmes que dans l'app, rien de secret).
    const ADRESSE = "https://ofxlalitkdbkwoyspzbk.supabase.co/rest/v1/rpc/montre_maj";
    const CLE = "sb_publishable_shk0WlA6XebTPGESEkJQ5A_YWUdOY-c";

    // Intervalle d'envoi, en minutes. Garmin permet pas moins que 5.
    const MINUTES = 5;
}
