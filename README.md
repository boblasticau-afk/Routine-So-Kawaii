# Ma routine — source V1

Application web statique, responsive et installable en PWA.

## Contenu
- 6 routines : matin, retour de l'école, soir, douche et soins, week-end, rangement de la chambre.
- To-do list : aujourd'hui, cette semaine, plus tard.
- Personnalisation de la couleur et du symbole.
- Édition des étapes et impression A4 / PDF.
- Sauvegarde locale dans le navigateur (`localStorage`).

## Lancer en local
Ouvrir `index.html` dans un navigateur. Pour tester l'installation PWA et le mode hors ligne, servir le dossier via un serveur HTTP local ou le déployer.

## Déployer sur Vercel
1. Créer un dépôt Git et y placer le contenu de ce dossier.
2. Importer le dépôt dans Vercel.
3. Choisir **Other** / aucun framework.
4. Laisser le répertoire racine à `.` ; aucune commande de build n'est nécessaire.
5. Déployer.

## Limites de cette V1
Les données sont stockées sur l'appareil et dans le navigateur utilisé. Elles ne sont pas synchronisées entre le téléphone du parent et celui de l'enfant. Il n'y a pas de compte ni de contrôle parental. La prochaine étape pour un usage multi-appareils sera une base Supabase avec authentification et règles d'accès.

Les soins après la douche sont volontairement génériques : adaptez-les avec l'enfant aux produits et gestes réellement utilisés. Cette application ne remplace pas les consignes d'un professionnel de santé.
