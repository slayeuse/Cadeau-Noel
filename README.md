# 🎁 Liste de Noël

Deux pages :

| Adresse | Pour qui | Ce qu'on y fait |
|---|---|---|
| `/` | Les invités | Voir les cadeaux, cliquer « Je l'achète » (leur prénom s'affiche) |
| `/admin.html` | Toi (protégé par un code) | Ajouter / supprimer des cadeaux. Les achats sont cachés, sauf si tu coches « spoiler » |

## Variables d'environnement Vercel

| Nom | Valeur |
|---|---|
| `SUPABASE_URL` | `https://<identifiant>.supabase.co` |
| `SUPABASE_ANON_KEY` | la clé **publishable** (`sb_publishable_…`) |
| `SUPABASE_SECRET_KEY` | la clé **secret** (`sb_secret_…`), utilisée uniquement côté serveur |
| `ADMIN_CODE` | le code de ton choix pour accéder à `/admin.html` |

Après avoir ajouté ou modifié une variable : **Redeploy**.

## Base de données
Dans Supabase → SQL Editor → colle `supabase.sql` → Run.
Le script peut être relancé sans perdre les cadeaux.

## Ajouter des cadeaux
1. **Coller un lien** dans la page de gestion → « Récupérer ».
2. Si le site bloque (Carrefour, Cloudflare, Cdiscount…) : utiliser le **bouton favori « ➕ Ajouter à ma liste »**
   (à glisser une fois dans la barre de favoris depuis la page de gestion). Sur la page du produit, un clic
   sur ce favori ouvre la page de gestion avec titre, prix et image déjà remplis.
3. Sinon, tout se remplit à la main.

## Sécurité
- Les invités ne peuvent que lire la liste et marquer / démarquer un achat.
- L'ajout et la suppression passent par le serveur avec le code `ADMIN_CODE` ; la clé secrète ne quitte jamais Vercel.
