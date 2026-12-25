import "./style.css";
import type { Produit, LignePanier, Tri } from "./types.ts";
import { catalogue } from "./catalogue.ts";
import { formatPrix, estTri, trierProduits, panierVersTexte, texteVersPanier } from "./outils.ts";
import { ajouterAuPanier,changerQuantite,retirerDuPanier,nombreArticles,quantiteDans,codeValide,resumeCommande,} from "./panier.ts";

function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const choixTri = trouver<HTMLSelectElement>("#tri");
const messageVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");
const formulairePromo = trouver<HTMLFormElement>("#formulaire-promo");
const champCode = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLSpanElement>("#sous-total");
const zoneRemise = trouver<HTMLSpanElement>("#remise");
const zoneLivraison = trouver<HTMLSpanElement>("#livraison");

let panier: LignePanier[] = texteVersPanier(localStorage.getItem("boutique-panier"), catalogue);
let tri: Tri = "aucun";
let codePromo = "";

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const stock = document.createElement("p");
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = "Ajouter au panier";

  const reste = produit.stock - quantiteDans(panier, produit.id);
  if (produit.stock === 0) {
    stock.textContent = "Rupture de stock";
    bouton.textContent = "Épuisé";
    bouton.disabled = true;
  } else if (reste === 0) {
    stock.textContent = "Tout le stock est dans votre panier";
    bouton.textContent = "Stock atteint";
    bouton.disabled = true;
  } else if (reste <= 3) {
    stock.textContent = `Plus que ${reste} disponible(s)`;
  } else {
    stock.textContent = `En stock : ${reste}`;
  }

  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });

  carte.append(titre, prix, stock, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  return catalogue.filter((produit) => {
    const bonneCategorie = categorie === "toutes" || produit.categorie === categorie;
    return bonneCategorie && produit.nom.toLowerCase().includes(texte);
  });
}

function afficherCatalogue(): void {
  const produits = trierProduits(produitsAffiches(), tri);
  if (produits.length === 0) {
    const message = document.createElement("p");
    message.textContent = "Aucun produit ne correspond à votre recherche.";
    zoneCatalogue.replaceChildren(message);
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

function creerBouton(texte: string, action: () => void): HTMLButtonElement {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = texte;
  bouton.addEventListener("click", () => {
    action();
    afficherPanier();
  });
  return bouton;
}

function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const element = document.createElement("li");
  const id = ligne.produit.id;

  const moins = creerBouton("-", () => {
    panier = changerQuantite(panier, id, -1);
  });
  const plus = creerBouton("+", () => {
    panier = changerQuantite(panier, id, 1);
  });
  plus.disabled = ligne.quantite >= ligne.produit.stock;
  const retirer = creerBouton("Retirer", () => {
    panier = retirerDuPanier(panier, id);
  });

  const texte = ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;
  element.append(moins, ` ${ligne.quantite} `, plus, texte, retirer);
  return element;
}

function afficherPanier(): void {
  afficherCatalogue();
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  compteur.textContent = String(nombreArticles(panier));
  messageVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;

  const resume = resumeCommande(panier, codePromo);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);

  localStorage.setItem("boutique-panier", panierVersTexte(panier));
}

champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);
choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    tri = choixTri.value;
    afficherCatalogue();
  }
});
boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) {
    panier = [];
    afficherPanier();
  }
});
formulairePromo.addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  codePromo = champCode.value;
  messagePromo.textContent = codeValide(codePromo)
    ? "Code TERANGA10 appliqué : 10 % de remise."
    : "Code inconnu.";
  afficherPanier();
});

afficherPanier();