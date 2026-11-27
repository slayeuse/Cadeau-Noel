# 🎁 Liste de Noël

Une seule page pour toute la famille :
- chacun crée un **compte (prénom + code à 4 chiffres)**, utilisable sur tous ses appareils ;
- chacun **ajoute ses envies** à sa liste (en collant un lien : image, titre et prix sont récupérés) ;
- chacun voit **la liste des autres** (un onglet par personne) et clique « Je l'offre » pour éviter les doublons ;
- **surprise** : sur sa propre liste, on ne voit pas ce qui a été pris.

## Mise en ligne
1. **Supabase** → SQL Editor → colle `supabase.sql` → Run.
2. **Vercel** → variables d'environnement :
   - `SUPABASE_URL` = `https://<identifiant>.supabase.co`
   - `SUPABASE_ANON_KEY` = la clé **publishable** (`sb_publishable_…`)
3. **Redeploy**, puis envoie le lien à la famille.

## Bon à savoir
- Les codes sont stockés chiffrés. Après 5 codes faux, le compte est bloqué 10 minutes.
- Code oublié : dans Supabase → Table Editor → `accounts`, supprimer la ligne de la personne ; elle recrée son compte avec le même prénom et retrouve sa liste.
- Toutes les actions passent par des fonctions qui vérifient le compte : personne ne peut modifier la liste d'un autre.
- Certains sites bloquent la lecture automatique : on remplit alors à la main.
