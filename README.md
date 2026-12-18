# UCLICKED

Le site du studio UCLICKED, qui fait des sites sur mesure pour les commerces, les artisans et les indépendants.

En ligne : https://naulio.github.io/perso-portfolio/

C'est encore une maquette. Le formulaire vérifie ce qu'on y écrit mais n'envoie rien, et les mentions légales restent à rédiger.

HTML, CSS et JavaScript, sans dépendance. Pour l'ouvrir en local :

```
python -m http.server 8000 --bind 127.0.0.1
```

puis http://127.0.0.1:8000/. Ajouter `#intro` pour revoir l'intro complète, ou `#final` pour aller directement au site.

## Version téléphone

Les téléphones qui ouvrent le lien reçoivent une version appli, dans `m/` : un écran par page, une barre d'onglets, et une intro au format de l'écran. Elle réutilise les moteurs de dessin du site ordinateur. On peut l'installer sur l'écran d'accueil.

- Pour la voir sur ordinateur : http://127.0.0.1:8000/m/ avec l'émulation téléphone du navigateur.
- Pour garder la version ordinateur sur un téléphone : ajouter `?pc` à l'adresse.

Polices : Anybody, Familjen Grotesk et Covered By Your Grace (Google Fonts, SIL Open Font License 1.1).
