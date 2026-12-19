// French — draft translation of the static pages; review before launch.
import type { DictPages } from './types.ts'

export const frPages: DictPages = {
  about: {
    title: 'À propos d’Indikartz',
    intro: 'Les exportateurs et artisans vérifiés de l’Inde, connectés aux acheteurs du monde entier — avec des estimations honnêtes du coût rendu.',
    sections: [
      {
        title: 'Ce que nous faisons',
        paragraphs: [
          'Indikartz met en relation les exportateurs vérifiés, les artisans et les petits fabricants de l’Inde avec des acheteurs du monde entier — et avec des entreprises en Inde. Une marketplace, deux façons d’acheter : le paiement direct pour les commandes standard, et un bureau de demandes de devis (RFQ) pour le volume, la fabrication sur mesure ou les négoctions commerciales.',
          'Chaque fiche produit indique ce dont un acheteur transfrontalier a réellement besoin : code HS, unité de mesure, quantité minimale de commande, statut de conformité à l’export, disponibilité pour la destination et estimation du coût rendu dans votre devise avant de vous engager.',
        ],
      },
      {
        title: 'Notre façon de travailler',
        items: [
          {
            label: 'Vendeurs vérifiés.',
            text: 'Les vendeurs effectuent la vérification KYC (certificat GST, PAN, chèque annulé, pièce d’identité du signataire) que notre équipe des opérations examine avant de les autoriser à commercer. La conformité à l’export est vérifiée produit par produit et pour chaque pays de destination.',
          },
          {
            label: 'Deux modèles d’exécution.',
            text: 'Les commandes marketplace partent du vendeur, avec un suivi que vous pouvez consulter. Les commandes « merchant-exporter » sont exécutées par Indikartz lui-même, à partir de notre réseau d’approvisionnement — un seul vendeur enregistré, une seule facture, un seul point de responsabilité.',
          },
          {
            label: 'Des prix honnêtes.',
            text: 'Les prix sont affichés en roupees et dans la devise d’affichage que vous choisissez, à partir d’un relevé de taux de change documenté. Les droits et taxes sont des estimations, clairement indiquées comme telles — jamais garanties.',
          },
        ],
      },
      {
        title: 'Ce que nous vendons',
        paragraphs: [
          'D’abord nos catégories patrimoniales : artisanat (laiton, sheesham et bois de rose), textiles, épices et thé, Ayurveda et décoration intérieure — sourcés auprès d’artisans indiens, conditionnés pour l’export et documentés pour la douane.',
        ],
      },
      {
        title: 'Parlons-en',
        paragraphs: [
          'Une question sur un produit, une commande ou un besoin en volume ? Écrivez à [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] — chaque message est lu par une personne. Les acheteurs disposant d’un compte entreprise peuvent aussi envoyer une RFQ et recevoir des devis du bureau commercial.',
        ],
      },
    ],
  },
  howItWorks: {
    title: 'Comment ça marche',
    intro: 'Du clic à la livraison : ce que font réellement les acheteurs, les vendeurs et le bureau commercial.',
    sections: [
      {
        title: 'Acheter en tant qu particulier',
        ordered: true,
        items: [
          {
            text: 'Parcourez le catalogue et ouvrez un produit. La page affiche le prix unitaire, la quantité minimale, les paliers de prix et une estimation du coût rendu pour votre destination.',
          },
          {
            text: 'Ajoutez au panier et passez au paiement. Saisissez votre adresse — l’estimation est recalculée avec les frais de port, la manutention, l’estimation des droits et la taxe réels.',
          },
          {
            text: 'Payez et confirmez. Vous recevez un numéro de commande que vous pouvez suivre à tout moment avec votre e-mail sur la page de suivi des commandes.',
          },
        ],
      },
      {
        title: 'Acheter en tant qu’entreprise',
        ordered: true,
        items: [
          {
            text: 'Créez un compte et ajoutez les informations de votre société. Une fois validée, vous débloquez les prix de gros et le bureau de demandes de devis.',
          },
          {
            text: 'Pour un besoin en volume ou sur mesure, envoyez une RFQ : produit, quantité, destination et éventuelles spécifications. Le bureau commercial la transmet à des exportateurs vérifiés et vous recevez des devis (versionnés, avec des conditions figées en INR).',
          },
          {
            text: 'Acceptez un devis — il devient une commande aux conditions convenues, verrouillées. Suivez les expéditions et les documents depuis votre compte.',
          },
        ],
        paragraphs: [
          'Commencez par [[le catalogue|/products]] ou par l’action « Request a quote » de la fiche produit.',
        ],
      },
      {
        title: 'Ce qui se passe après la commande',
        ordered: true,
        items: [
          {
            label: 'Confirmation.',
            text: 'L’instantané de commande fige le prix, le taux de change et les conditions — les modifications ultérieures ne changent jamais vos commandes passées.',
          },
          {
            label: 'Traitement de l’export.',
            text: 'Notre équipe opérations complète la liste documentaire (facture commerciale, liste de colisage, certificat d’origine lorsque requis) et dégage la douane.',
          },
          {
            label: 'Expédition et suivi.',
            text: 'Chaque envoi obtient un transporteur, un numéro de suivi et une chronologie d’événements que vous suivez depuis votre compte ou la page de suivi des commandes.',
          },
          {
            label: 'Livraison et documents.',
            text: 'Les factures et listes de colisage se téléchargent en PDF depuis la page de votre commande.',
          },
        ],
      },
      {
        title: 'Retours et remboursements',
        paragraphs: [
          'Le remboursement suit un parcours documenté : demande → approbation → traitement ; les remboursements traités réduisent les données financières de votre commande et vous sont envoyés par e-mail. Consultez la [[page retours|/returns]] pour le détail.',
        ],
      },
    ],
  },
  exportShipping: {
    title: 'Export et expédition',
    intro: 'Destinations, estimations de coûts rendus, documentation d’export, suivi et exceptions.',
    sections: [
      {
        title: 'Destinations',
        paragraphs: [
          'Nous expédions en Inde (domestique) et vers nos destinations d’export actives. Chaque fiche produit affiche la disponibilité pour la destination choisie ; certains produits sont restreints dans certains pays tant que la vérification de conformité n’est pas terminée pour cet itinéraire.',
        ],
      },
      {
        title: 'Estimations du coût rendu',
        paragraphs: [
          'Avant de commander, l’estimation affichée sur le produit et dans votre panier se décompose ainsi :',
          'Les autorités douanières du pays de destination fixent les droits finals. Nous préparons une documentation honnête (codes HS, facture commerciale, liste de colisage) pour流体iser le dédouanement, mais nous ne pouvons ni avancer ni garantir les frais d’un autre gouvernement.',
        ],
        items: [
          { text: 'Sous-total produits au prix qui vous est appliqué (palier → gros → détail)' },
          { text: 'Frais de port et de manutention pour la destination' },
          { text: 'Estimation des droits et de la taxe — clairement indiquées comme estimations, jamais garanties' },
          { text: 'Conversion dans la devise d’affichage avec le relevé de change figé de votre commande' },
        ],
      },
      {
        title: 'Documentation d’export',
        paragraphs: [
          'Chaque commande d’export suit une liste de contrôle documentée — facture commerciale, liste de colisage et certificat d’origine lorsque la catégorie ou la destination l’exige — avec un statut douanier suivi par commande. Dès que le traitement avance, les PDF de facture et de liste de colisage se téléchargent depuis la page de votre commande.',
        ],
      },
      {
        title: 'Suivi',
        paragraphs: [
          'Chaque envoi porte un transporteur, un numéro de suivi et une chronologie d’événements (préparé → expédié → en transit → en livraison → livré). Suivez n’importe quelle commande avec son numéro et l’e-mail de commande sur la [[page de suivi des commandes|/order]] ; les acheteurs entreprise voient les mêmes chronologies, plus les exceptions d’expédition, depuis leur compte.',
        ],
      },
      {
        title: 'Exceptions',
        paragraphs: [
          'Retards, dommages, pertes et blocages douaniers sont consignés comme exceptions sur l’expédition. Notre équipe opérations traite chacune jusqu’à sa résolution ; vous voyez la note de résolution sur la chronologie de suivi, et les interruptions importantes sont signalées par e-mail.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contact',
    intro: 'Chaque message est lu par une personne. Commandes, besoins en volume, comptes entreprises et onboarding vendeurs.',
    sections: [
      {
        title: 'Écrivez-nous',
        paragraphs: [
          'Écrivez à [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] — chaque message est lu par une personne. Indiquez votre numéro de commande (si vous en avez une) et nous revenons vers vous rapidement.',
        ],
      },
      {
        title: 'Ce que nous pouvons traiter',
        items: [
          {
            label: 'Commandes et suivi :',
            text: 'statut d’expédition, retards, exceptions de livraison, copies de documents.',
          },
          {
            label: 'Volume et sur-mesure :',
            text: 'envoyez une [[RFQ|/products]] depuis n’importe quelle fiche produit, ou écrivez-nous et le bureau commercial la transmettra.',
          },
          {
            label: 'Comptes entreprises :',
            text: 'validation des paliers de gros, vérification du profil entreprise, questions sur les factures et la GST.',
          },
          {
            label: 'Remboursements :',
            text: 'partez de la page de votre commande ou écrivez-nous ; le remboursement suit le parcours documenté : demande → approbation → traitement.',
          },
          {
            label: 'Vendre :',
            text: 'onboarding vendeur (KYC, catégories, conformité export) — écrivez-nous depuis votre adresse professionnelle.',
          },
        ],
      },
      {
        title: 'Délais de réponse',
        paragraphs: [
          'Nous visons une réponse sous un jour ouvré. Les questions sur la documentation d’export et la douane pendant les fenêtres de traitement peuvent prendre un peu plus de temps ; les e-mails liés à une commande sont traités dans l’ordre de réception.',
        ],
      },
      {
        title: 'Informations enregistrées',
        paragraphs: [
          'La raison sociale, l’adresse, le GSTIN et l’IEC figurant sur votre facture sont les informations enregistrées de votre commande ; elles apparaissent sur la facture commerciale et les PDF de facture GST/fiscale téléchargeables depuis la page de votre commande.',
        ],
      },
    ],
  },
  faq: {
    title: 'FAQ',
    intro: 'Réponses rapides sur les commandes, les prix, l’expédition, la douane, les paiements et les comptes.',
    sections: [
      {
        title: 'Commandes et prix',
        qa: [
          {
            q: 'Pourquoi le prix diffère-t-il entre la fiche produit et le paiement ?',
            a: 'La fiche produit affiche votre estimation dans la devise d’affichage ; le paiement recalcule avec les frais de port, la manutention, l’estimation des droits et la taxe réels pour votre adresse. Votre commande fige le prix et le taux de change à la validation — les changements ultérieurs ne modifient jamais une commande passée.',
          },
          {
            q: 'Qu’est-ce que la quantité minimale de commande (MOQ) ?',
            a: 'La quantité minimale de commande — le plus petit nombre d’unités qu’un vendeur accepte par commande pour ce produit. Elle est affichée sur chaque fiche produit.',
          },
          {
            q: 'Puis-je négocier ou acheter en volume ?',
            a: 'Oui. Les comptes entreprises peuvent envoyer une RFQ (demande de devis) depuis n’importe quelle fiche produit ; le bureau commercial la transmet à des exportateurs vérifiés et vous recevez des devis versionnés que vous pouvez accepter pour créer une commande.',
          },
        ],
      },
      {
        title: 'Expédition et douane',
        qa: [
          {
            q: 'Combien de temps prend la livraison ?',
            a: 'Chaque produit et chaque destination affiche un délai de livraison estimé. Les trajets d’export prennent généralement plus de temps que le domestic ; l’estimation au paiement utilise la règle de livraison en vigueur pour votre destination.',
          },
          {
            q: 'Vais-je payer des droits de douane ?',
            a: 'Les droits sont fixés par le pays de destination. Nous affichons au paiement une estimation clairement étiquetée et préparons une documentation complète (code HS, facture commerciale, liste de colisage) pour faciliter le dédouanement — mais nous ne pouvons ni garantir ni avancer les frais d’un autre gouvernement.',
          },
          {
            q: 'Puis-je suivre mon envoi ?',
            a: 'Oui. Chaque commande dispose d’une page de suivi (numéro de commande + votre e-mail) avec le transporteur, le numéro de suivi et une chronologie complète des événements, y compris les exceptions et leur résolution.',
          },
        ],
      },
      {
        title: 'Paiements et remboursements',
        qa: [
          {
            q: 'Quels moyens de paiement fonctionnent ?',
            a: 'Les cartes internationales ainsi que UPI, les cartes et le net banking indiens sont en cours d’intégration ; tant qu’un prestataire n’est pas en production, le paiement utilise le flux de confirmation manuelle de la plateforme et vous êtes contacté pour les modalités de règlement.',
          },
          {
            q: 'Comment fonctionnent les remboursements ?',
            a: 'Le remboursement suit un parcours documenté : demande → approbation → traitement. Une fois traité, le montant revient sur votre moyen de paiement d’origine (ou est réglé manuellement lorsque le prestataire l’exige), et vous recevez un e-mail de confirmation.',
          },
        ],
      },
      {
        title: 'Comptes',
        qa: [
          {
            q: 'Ai-je besoin d’un compte pour acheter ?',
            a: 'Non — l’achat en tant qu’invité fonctionne, et vous pouvez suivre n’importe quelle commande avec son numéro et l’e-mail utilisé au paiement. Un compte ajoute l’historique des commandes, les factures, les RFQ et les prix entreprise.',
          },
          {
            q: 'Qu’est-ce qu’un compte entreprise ?',
            a: 'Un profil acheteur vérifié (GSTIN et coordonnées de la société) qui débloque les prix de gros et le bureau de demandes de devis. Postulez depuis la page de votre compte après inscription.',
          },
        ],
      },
      {
        title: 'Toujours bloqué ?',
        paragraphs: [
          'Écrivez à [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] ou lisez les pages [[export et expédition|/export-shipping]] et [[retours|/returns]].',
        ],
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    intro: 'Ce que nous collectons, pourquoi nous l’utilisons, qui le voit et vos droits.',
    updated: 'Dernière mise à jour : 17 décembre 2026.',
    sections: [
      {
        title: '1. Ce que nous collectons',
        items: [
          {
            label: 'Données de compte :',
            text: 'nom, e-mail, téléphone et, pour les comptes entreprises, nom de société, GSTIN et adresse que vous fournissez.',
          },
          {
            label: 'Données de commande :',
            text: 'adresses de livraison et de facturation, contenu des commandes, prix, devise et relevé de change, références de paiement (jamais les numéros complets de carte — les prestataires de paiement traitent les données de carte).',
          },
          {
            label: 'Données d’usage :',
            text: 'journaux serveur de base (IP, agent utilisateur, horodatages) utilisés pour prévenir les abus et limiter le débit.',
          },
          {
            label: 'Données de communication :',
            text: 'les e-mails que vous envoyez au support et les e-mails de notification que nous vous envoyons.',
          },
        ],
      },
      {
        title: '2. Pourquoi nous l’utilisons',
        items: [
          { text: 'Pour traiter les commandes : préparation, documentation d’export, expédition, livraison et service après-vente.' },
          { text: 'Pour facturer correctement (factures GST/fiscales pour l’Inde, factures commerciales pour l’export).' },
          {
            text: 'Pour prévenir la fraude et les abus (limitation de débit, vérification des signatures de webhooks, journaux d’audit des actions des opérateurs).',
          },
          {
            text: 'Pour envoyer les e-mails transactionnels : confirmations de commande, mises à jour d’expédition et de livraison, avis de remboursement, messages de RFQ et de devis.',
          },
        ],
        paragraphs: ['Nous ne vendons pas vos données personnelles.'],
      },
      {
        title: '3. Qui les voit',
        items: [
          {
            label: 'Les vendeurs :',
            text: 'pour les commandes marketplace, le vendeur concerné voit votre nom, votre adresse et le contenu de la commande afin de l’exécuter. Les commandes merchant-exporter sont exécutées par Indikartz ; les informations fournisseurs restent internes.',
          },
          {
            label: 'Logistique et douane :',
            text: 'les transporteurs et les autorités douanières reçoivent l’adresse, le contenu et la valeur nécessaires au mouvement transfrontalier.',
          },
          {
            label: 'Les prestataires de paiement :',
            text: 'le montant et la référence de commande nécessaires pour encaisser.',
          },
          {
            label: 'Les prestataires de services :',
            text: 'hébergement, envoi d’e-mails et infrastructure de recherche agissant sous contrat.',
          },
        ],
      },
      {
        title: '4. Documents KYC et de conformité',
        paragraphs: [
          'Les documents KYC des vendeurs et les certificats de conformité des produits sont stockés en privé et ne sont jamais publiquement accessibles par lien ; l’accès est limité par rôle et les liens de documents sont signés et expirables. Les données d’acheteurs impliquées dans les contrôles de conformité sont conservées aussi longtemps que la loi l’exige.',
        ],
      },
      {
        title: '5. Conservation',
        paragraphs: [
          'Les dossiers de commande, de facture et de douane sont conservés conformément aux exigences fiscales et d’export indiennes. Les données de compte sont conservées tant que votre compte est actif ; vous pouvez demander la suppression de ce que la loi n’oblige pas à conserver.',
        ],
      },
      {
        title: '6. Vos droits',
        paragraphs: [
          'Vous pouvez accéder à vos données personnelles, les corriger ou demander leur suppression, et retirer votre consentement au marketing (les e-mails transactionnels sont nécessaires au traitement de vos commandes). Écrivez à [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] et nous répondrons dans un délai raisonnable.',
        ],
      },
      {
        title: '7. Sécurité',
        paragraphs: [
          'Cookies de session HttpOnly, contrôle d’accès par rôle, limitation de débit, liens privés signés, journaux d’audit opérateur en ajout seul et vérification des signatures de webhooks sont en place. Aucun système n’est parfaitement sécurisé ; signalez toute préoccupation à l’adresse support.',
        ],
      },
      {
        title: '8. Modifications',
        paragraphs: [
          'Nous publierons les modifications sur cette page avec une date révisée. Les changements importants affectant notre usage des données existantes seront signalés par e-mail lorsque nous en avons une.',
        ],
      },
    ],
  },
  terms: {
    title: 'Conditions de service',
    intro: 'Les règles d’utilisation d’Indikartz en tant qu’acheteur, vendeur ou fournisseur.',
    updated: 'Dernière mise à jour : 17 décembre 2026.',
    sections: [
      {
        title: '1. À propos de ces conditions',
        paragraphs: [
          'Indikartz est une marketplace d’export exploitée depuis l’Inde. Ces conditions régissent l’accès à la plateforme et son utilisation par les acheteurs, les vendeurs et les fournisseurs. Le vendeur enregistré de votre commande (Indikartz ou le vendeur concerné, selon le modèle d’exécution indiqué sur votre facture) est identifié sur le PDF de facture. En passant commande, vous acceptez ces conditions.',
        ],
      },
      {
        title: '2. Comptes',
        paragraphs: [
          'Vous devez fournir des informations d’inscription exactes et les tenir à jour. Les comptes entreprises exigent des coordonnées société vérifiées. Vous êtes responsable de l’activité menée sous vos identifiants. Nous pouvons suspendre les comptes utilisés pour de la fraude, des abus ou un commerce illégal.',
        ],
      },
      {
        title: '3. Commandes et prix',
        items: [
          {
            text: 'Les fiches produit, le panier et le paiement affichent les prix, la quantité minimale, les règles de paliers et les estimations du coût rendu. Les estimations de droits et taxes sont indicatives et non garanties — les autorités douanières de destination fixent les frais définitifs.',
          },
          {
            text: 'À la validation d’une commande, son prix, sa devise et son relevé de change sont figés. Aucune partie ne peut modifier unilatéralement une commande passée.',
          },
          {
            text: 'Nous pouvons annuler une commande (avec remboursement intégral des sommes encaissées) en cas d’erreur de prix, de stock, de restriction de conformité ou de fraude suspectée ; vous en serez informé.',
          },
          {
            text: 'Les devis RFQ sont versionnés et limités dans le temps ; accepter un devis le convertit en commande aux conditions figées.',
          },
        ],
      },
      {
        title: '4. Paiement',
        paragraphs: [
          'Le paiement est encaissé via le prestataire configuré pour votre destination et votre devise. Une commande est confirmée lorsque le paiement est encaissé (ou, lorsque le paiement à la livraison est proposé, lorsque l’obligation est réglée selon les conditions de livraison affichées). Les paiements échoués peuvent être réessayés depuis votre compte ou en contactant le support.',
        ],
      },
      {
        title: '5. Expédition, douane et risques',
        items: [
          {
            text: 'Les délais de livraison sont des estimations. Les expéditions d’export dépendent des transporteurs et du dédouanement, hors de notre contrôle.',
          },
          {
            text: 'Vous êtes responsable de fournir une adresse de livraison complète et correcte, ainsi que des autorisations d’importation éventuellement requises dans votre pays.',
          },
          {
            text: 'Les exceptions (retard, dommage, perte, blocage douanier) sont consignées et traitées jusqu’à leur résolution ; les interruptions importantes sont signalées par e-mail.',
          },
        ],
      },
      {
        title: '6. Remboursements et annulation',
        paragraphs: [
          'Le remboursement suit le parcours documenté : demande → approbation → traitement, et revient sur le moyen de paiement d’origine lorsque le prestataire le permet. L’annulation avant expédition dépend de l’étape d’exécution ; après expédition, la politique de retour s’applique.',
        ],
      },
      {
        title: '7. Usage acceptable',
        paragraphs: [
          'Pas de scraping, pas de revente de données de la plateforme, pas de tentative de contourner les limites de débit ou les contrôles de sécurité, pas de contrefaçons ni de produits restreints, pas de commerce violant les lois applicables de contrôle des exportations et de sanctions. Les vendeurs ne peuvent lister que des produits dont ils sont vérifiés et titulaires des autorisations d’export.',
        ],
      },
      {
        title: '8. Propriété intellectuelle',
        paragraphs: [
          'Les logiciels, la marque et les contenus de la plateforme appartiennent à Indikartz. Les fiches produits, images et descriptions fournies par les vendeurs restent la propriété des vendeurs concernés, qui accordent à la plateforme le droit de les afficher à des fins commerciales.',
        ],
      },
      {
        title: '9. Responsabilité',
        paragraphs: [
          'Dans les limites autorisées par la loi, notre responsabilité globale au titre d’une réclamation liée à une commande est limitée au montant payé pour cette commande. Aucune disposition de ces conditions n’exclut une responsabilité qui ne peut l’être en droit.',
        ],
      },
      {
        title: '10. Droit applicable',
        paragraphs: [
          'Ces conditions sont régies par le droit indien, avec compétence exclusive des tribunaux du lieu d’établissement enregistré du vendeur (indiqué sur votre facture). Les litiges avec les acheteurs entreprises peuvent d’abord être soumis au support desk pour une résolution de bonne foi.',
        ],
      },
      {
        title: '11. Modifications',
        paragraphs: [
          'Nous pouvons mettre à jour ces conditions ; la date révisée ci-dessus reflète la version en vigueur. Continuer à utiliser la plateforme après une modification vaut acceptation. Questions : [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]].',
        ],
      },
    ],
  },
  returns: {
    title: 'Retours et remboursements',
    intro: 'Éligibilité, demande de remboursement, montants et délais.',
    sections: [
      {
        title: 'Éligibilité',
        items: [
          {
            label: 'Article défectueux, endommagé ou erroné :',
            text: 'éligible — signalez-le dans les 7 jours suivant la livraison, avec photos.',
          },
          {
            label: 'Changement d’avis :',
            text: 'non éligible pour les commandes d’export (la logistique de retour transfrontalière coûte prohibitivement cher et la plupart des produits exportés sont fabriqués sur commande). Les commandes en Inde peuvent être éligibles sous 7 jours, non ouvertes et dans leur emballage d’origine, selon les règles de catégorie du vendeur.',
          },
          {
            label: 'Produits périssables, fabriqués sur mesure et scellés pour l’hygiène',
            text: '(de nombreux produits Ayurveda et épices) : vente finale sauf défaut.',
          },
        ],
      },
      {
        title: 'Comment demander',
        ordered: true,
        items: [
          {
            text: 'Écrivez à [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] avec votre numéro de commande, l’article (les articles) et le motif (les photos aident).',
          },
          { text: 'Nous examinons la demande et l’approuvons ou la refusons — vous recevez la décision par e-mail.' },
          {
            text: 'Les remboursements approuvés sont traités sur le moyen de paiement d’origine (ou réglés manuellement lorsque le prestataire l’exige). Vous recevez un e-mail de confirmation une fois le traitement effectué.',
          },
        ],
      },
      {
        title: 'Montants remboursés',
        items: [
          {
            text: 'Article défectueux/endommagé/erroné : remboursement intégral du prix de l’article ; le remboursement des frais de port dépend de la cause du problème.',
          },
          {
            text: 'Les remboursements partiels (par exemple une unité d’une commande de plusieurs unités) ne réduisent que la ligne de commande concernée.',
          },
          {
            text: 'Les remboursements réduisent l’enregistrement financier de la commande et sont visibles dans votre historique de commandes et vos factures.',
          },
        ],
      },
      {
        title: 'Délais',
        paragraphs: [
          'Examen de la demande : sous 2 jours ouvrés. Remboursement traité : il apparaît sur votre relevé selon le délai de votre prestataire (généralement 5 à 10 jours ouvrés pour les cartes, plus rapide pour UPI). Les droits de douane payés au gouvernement de destination ne nous sont pas remboursables — nous pouvons fournir les documents soutenant une réclamation auprès de vos autorités douanières.',
        ],
      },
      {
        title: 'Exceptions et litiges',
        paragraphs: [
          'Si une expédition est enregistrée comme perdue ou endommagée en transit, le processus de remboursement ou de réclamation démarre automatiquement à partir de l’enregistrement de l’exception — vous n’avez rien à relancer. Les litiges sur une décision peuvent être escaladés en répondant à l’e-mail de décision ; voir les [[conditions de service|/terms]] pour la clause sur les litiges.',
        ],
      },
    ],
  },
}
