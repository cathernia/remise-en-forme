# Mini-app de montre « Remise en forme »

Envoie les pas pis les calories de la montre Garmin à l'app, aux 5 minutes, par le Bluetooth du cell.

1. Dans l'app : Réglages > Montre Garmin > « Créer mon code ».
2. Ouvre ce dossier dans VS Code (avec l'extension Monkey C).
3. Dans `source/Config.mc`, remplace `COLLE-TON-CODE` par ton code (garde les guillemets).
4. Commande « Monkey C: Edit Products » : coche ta montre.
5. Commande « Monkey C: Build for Device » : choisis ta montre pis un dossier de sortie.
6. Branche la montre par USB pis copie le fichier `.prg` dans `GARMIN/APPS`.
7. Débranche, ouvre « Remise en forme » une fois sur la montre. Ensuite ça roule tout seul.

Une personne = un code = une compilation. Pour une deuxième montre, refais les étapes avec l'autre code.
