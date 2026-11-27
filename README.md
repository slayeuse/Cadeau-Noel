# 🎁 Liste de Noël

Une seule page pour toute la famille :
- chacun entre son prénom et **ajoute ses envies** à sa liste (en collant un lien : image, titre et prix sont récupérés) ;
- chacun voit **la liste des autres** (un onglet par personne) et clique « Je l'offre » pour éviter les doublons ;
- **surprise** : sur sa propre liste, on ne voit pas ce qui a été pris.

## Mise en ligne
1. **Supabase** → SQL Editor → colle `supabase.sql` → Run.
2. **Vercel** → variables d'environnement :
   - `SUPABASE_URL` = `https://<identifiant>.supabase.co`
   - `SUPABASE_ANON_KEY` = la clé **publishable** (`sb_publishable_…`)
3. **Redeploy**, puis envoie le lien à la famille.

## Bon à savoir
- La liste est liée au **prénom** : il faut taper le même sur le téléphone et l'ordinateur.
- Certains sites bloquent la lecture automatique : on remplit alors à la main.
- Pas de mot de passe : ne partage le lien qu'avec la famille.
