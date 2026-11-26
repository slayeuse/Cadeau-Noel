# 🎁 Liste de Noël

Une liste de cadeaux partagée en famille :
- on colle le lien d'un produit → le site récupère **l'image, le titre et le prix** ;
- on choisit **pour qui** est le cadeau ;
- tout le monde voit la liste et clique sur **« Je l'achète »** pour éviter les doublons ;
- **mode surprise** : on ne voit pas si les cadeaux qui sont *pour soi* ont été achetés.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | Le site |
| `api/preview.js` | Fonction serveur qui lit la page produit (image, titre, prix) |
| `api/config.js` | Fournit au site les clés Supabase (lues dans Vercel) |
| `supabase.sql` | Crée la table de la liste |

## Mise en ligne (≈ 10 min)

### 1. Supabase (la base de données partagée)
1. Sur https://supabase.com → **New project**.
2. **SQL Editor** → **New query** → colle le contenu de `supabase.sql` → **Run**.
3. **Project Settings → API** : note la **Project URL** et la clé **anon public**.

### 2. Vercel (l'hébergement)
1. Mets ce dossier sur un dépôt GitHub (ou glisse-le avec `vercel` en ligne de commande).
2. Sur https://vercel.com → **Add New → Project** → importe le dépôt. Pas de réglage de build à changer (« Other »).
3. Dans **Settings → Environment Variables**, ajoute :
   - `SUPABASE_URL` = la Project URL
   - `SUPABASE_ANON_KEY` = la clé anon public
4. **Redeploy**. C'est en ligne. Pour ton propre nom de domaine : **Settings → Domains**.

Envoie ensuite le lien à la famille : chacun entre son prénom à la première visite.

## Bon à savoir
- **Amazon et quelques gros sites bloquent parfois la lecture automatique.** Dans ce cas le formulaire s'ouvre quand même et on remplit le titre / prix / image à la main (clic droit sur l'image du produit → « Copier l'adresse de l'image »).
- Si deux personnes cliquent « Je l'achète » en même temps, seule la première est retenue ; l'autre est prévenue.
- La liste se met à jour en direct chez tout le monde.
- Sécurité : il n'y a pas de mot de passe, toute personne qui a le lien peut modifier la liste. Ne le partage qu'avec la famille.
