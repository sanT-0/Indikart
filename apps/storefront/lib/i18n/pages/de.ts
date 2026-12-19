// German — draft translation of the static pages; review before launch.
import type { DictPages } from './types.ts'

export const dePages: DictPages = {
  about: {
    title: 'Über Indikartz',
    intro: 'Verifizierte indische Exporteure und Handwerker, verbunden mit Käufern weltweit – mit ehrlichen Schätzungen der Landungskosten.',
    sections: [
      {
        title: 'Was wir tun',
        paragraphs: [
          'Indikartz verbindet verifizierte Exporteure, Handwerker und kleine Hersteller Indiens mit Käufern weltweit – und mit Unternehmen in Indien. Ein Marktplatz, zwei Wege zu kaufen: Direktkasse für Standardbestellungen und ein Anfragebüro für Kostenvoranschläge (RFQ) für Mengen-, Sonderanfertigungs- und Verhandlungsgeschäfte.',
          'Jede Produktseite liefert die Angaben, die ein grenzüberschreitender Käufer wirklich braucht: HS-Code, Maßeinheit, Mindestbestellmenge, Export-Compliance-Status, Verfügbarkeit am Zielort und eine Schätzung der Landungskosten in Ihrer Währung, bevor Sie sich festlegen.',
        ],
      },
      {
        title: 'So arbeiten wir',
        items: [
          {
            label: 'Verifizierte Verkäufer.',
            text: 'Verkäufer absolvieren die KYC-Prüfung (GST-Zertifikat, PAN, Scheck über den eingelegten Betrag, Identität des Unterzeichners), die unser Operations-Team prüft, bevor sie handeln dürfen. Die Export-Compliance wird je Produkt und je Zielland geprüft.',
          },
          {
            label: 'Zwei Abwicklungsmodelle.',
            text: 'Marktplatz-Bestellungen versenden wir direkt vom Verkäufer mit nachverfolgbarer Sendung. Merchant-Exporter-Bestellungen wickelt Indikartz selbst ab, bezogen aus unserem Liefernetz – ein Verkäufer of Record, eine Rechnung, ein Verantwortungspunkt.',
          },
          {
            label: 'Ehrliche Preise.',
            text: 'Preise zeigen wir in indischen Rupien und in Ihrer Anzeigewährung, auf Basis eines dokumentierten Wechselkurs-Snapshots. Zölle und Steuern sind Schätzungen, klar als solche gekennzeichnet – niemals garantiert.',
          },
        ],
      },
      {
        title: 'Was wir verkaufen',
        paragraphs: [
          'Zuerst unsere traditionsreichen Kategorien: Handwerk (Messing, Sheesham- und Rosenholzkunst), Textilien, Gewürze und Tee, Ayurveda und Wohnaccessoires – von indischen Herstellern, exportfertig verpackt und zollfertig dokumentiert.',
        ],
      },
      {
        title: 'Sprechen Sie uns an',
        paragraphs: [
          'Fragen zu einem Produkt, einer Bestellung oder einem Mengenbedarf? Schreiben Sie an [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] – jede Nachricht liest ein Mensch. Käufer mit Geschäftskonto können außerdem eine RFQ stellen und Angebote vom Trade Desk erhalten.',
        ],
      },
    ],
  },
  howItWorks: {
    title: 'So funktioniert es',
    intro: 'Vom Stöbern bis zur Lieferung: Was Käufer, Verkäufer und Trade-Desk tatsächlich tun.',
    sections: [
      {
        title: 'Als Privatperson einkaufen',
        ordered: true,
        items: [
          {
            text: 'Katalog durchstöbern und ein Produkt öffnen. Die Seite zeigt Stückpreis, Mindestbestellmenge, Preisstaffeln und eine Schätzung der Landungskosten für Ihr Zielland.',
          },
          {
            text: 'In den Warenkorb legen und zur Kasse. Geben Sie Ihre Adresse ein – die Schätzung wird mit echten Versand-, Bearbeitungs-, Zoll- und Steuerwerten neu berechnet.',
          },
          {
            text: 'Zahlen und bestätigen. Sie erhalten eine Bestellnummer, die Sie jederzeit mit Ihrer E-Mail-Adresse auf der Sendungsverfolgung nachverfolgen können.',
          },
        ],
      },
      {
        title: 'Als Unternehmen einkaufen',
        ordered: true,
        items: [
          {
            text: 'Konto anlegen und die Unternehmensdaten hinterlegen. Nach der Freigabe schalten Sie Großhandelspreise und das Anfragebüro frei.',
          },
          {
            text: 'Für Mengen- oder Sonderanforderungen stellen Sie eine RFQ: Produkt, Menge, Zielland und gewünschte Spezifikationen. Das Trade Desk leitet sie an verifizierte Exporteure weiter, und Sie erhalten versionierte Kostenvoranschläge (mit in INR eingefrorenen Konditionen).',
          },
          {
            text: 'Nehmen Sie ein Angebot an – es wird zur Bestellung mit den vereinbarten, fixierten Konditionen. Sendungen und Dokumente verfolgen Sie in Ihrem Konto.',
          },
        ],
        paragraphs: [
          'Starten Sie im [[Katalog|/products]] oder über die Aktion „Angebot anfordern“ auf der Produktseite.',
        ],
      },
      {
        title: 'Was nach der Bestellung passiert',
        ordered: true,
        items: [
          {
            label: 'Bestätigung.',
            text: 'Die Bestellmomentaufnahme friert Preis, Wechselkurs und Konditionen ein – spätere Änderungen verändern frühere Bestellungen nie.',
          },
          {
            label: 'Exportabwicklung.',
            text: 'Unser Operations-Team erledigt die Dokumenten-Checkliste (Handelsrechnung, Packliste, Ursprungsschein, wo erforderlich) und klärt den Zoll.',
          },
          {
            label: 'Versand und Tracking.',
            text: 'Jede Sendung erhält einen Frachtführer, eine Sendungsnummer und eine Ereignis-Chronologie, die Sie aus Ihrem Konto oder von der Sendungsverfolgung aus verfolgen können.',
          },
          {
            label: 'Lieferung und Dokumente.',
            text: 'Rechnungen und Packlisten laden Sie als PDF von Ihrer Bestellseite herunter.',
          },
        ],
      },
      {
        title: 'Rückgabe und Erstattung',
        paragraphs: [
          'Erstattungen laufen über einen dokumentierten Ablauf: Anfrage → Freigabe → Bearbeitung; bearbeitete Erstattungen mindern die Finanzdaten Ihrer Bestellung und werden Ihnen per E-Mail zugesandt. Details finden Sie auf der [[Rückgabeseite|/returns]].',
        ],
      },
    ],
  },
  exportShipping: {
    title: 'Export und Versand',
    intro: 'Ziele, Landungskosten-Schätzungen, Exportdokumentation, Sendungsverfolgung und Ausnahmen.',
    sections: [
      {
        title: 'Ziele',
        paragraphs: [
          'Wir versenden innerhalb Indiens (Inland) und in unsere aktiven Exportziele. Jede Produktseite zeigt die Verfügbarkeit für Ihr gewähltes Ziel; manche Produkte sind in einzelnen Ländern eingeschränkt, bis die Compliance-Prüfung für diese Route abgeschlossen ist.',
        ],
      },
      {
        title: 'Landungskosten-Schätzungen',
        paragraphs: [
          'Vor der Bestellung gliedert sich die Schätzung auf der Produktseite und in Ihrem Warenkorb so auf:',
          'Die Zollbehörden des Ziellandes legen die endgültigen Abgaben fest. Wir erstellen korrekte Unterlagen (HS-Codes, Handelsrechnung, Packliste), damit die Abfertigung reibungslos verläuft – wir können jedoch Gebühren anderer Regierungen weder vorab übernehmen noch garantieren.',
        ],
        items: [
          { text: 'Produktzwischensumme zum für Sie ermittelten Preis (Staffel → Großhandel → Einzelhandel)' },
          { text: 'Versand und Bearbeitung für das Zielland' },
          { text: 'Zollschätzung und Steuer – klar als Schätzung gekennzeichnet, niemals garantiert' },
          { text: 'Umrechnung in die Anzeigewährung mit dem eingefrorenen Wechselkurs-Snapshot Ihrer Bestellung' },
        ],
      },
      {
        title: 'Exportdokumentation',
        paragraphs: [
          'Jede Exportbestellung durchläuft eine dokumentierte Checkliste – Handelsrechnung, Packliste und Ursprungsschein, sofern Kategorie oder Ziel es verlangen – mit pro Bestellung verfolgtem Zollstatus. Rechnung und Packliste stehen als PDF auf Ihrer Bestellseite bereit, sobald die Abwicklung fortschreitet.',
        ],
      },
      {
        title: 'Sendungsverfolgung',
        paragraphs: [
          'Jede Sendung trägt Frachtführer, Sendungsnummer und Ereignis-Chronologie (verpackt → versandt → unterwegs → zur Zustellung → zugestellt). Verfolgen Sie jede Bestellung mit Nummer und Bestell-E-Mail auf der [[Sendungsverfolgung|/order]]; Geschäftskunden sehen dieselben Chronologien sowie Versandausnahmen in ihrem Konto.',
        ],
      },
      {
        title: 'Ausnahmen',
        paragraphs: [
          'Verzögerungen, Schäden, Verlust und Zollfestsetzungen werden als Ausnahmen an der Sendung protokolliert. Unser Operations-Team bearbeitet jede bis zur Lösung; die Lösungsnotiz sehen Sie in der Tracking-Chronologie, und erhebliche Unterbrechungen kommunizieren wir per E-Mail.',
        ],
      },
    ],
  },
  contact: {
    title: 'Kontakt',
    intro: 'Jede Nachricht liest ein Mensch. Bestellungen, Mengenbedarf, Geschäftskonten und Verkäufer-Onboarding.',
    sections: [
      {
        title: 'Schreiben Sie uns',
        paragraphs: [
          'Schreiben Sie an [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] – jede Nachricht liest ein Mensch. Nennen Sie uns Ihre Bestellnummer (falls vorhanden), wir melden uns schnell zurück.',
        ],
      },
      {
        title: 'Wobei wir helfen können',
        items: [
          {
            label: 'Bestellungen und Tracking:',
            text: 'Sendungsstatus, Verzögerungen, Zustellausnahmen, Dokumentkopien.',
          },
          {
            label: 'Mengen und Sonderanfertigungen:',
            text: 'Stellen Sie von jeder Produktseite aus eine [[RFQ|/products]], oder schreiben Sie uns – das Trade Desk leitet sie weiter.',
          },
          {
            label: 'Geschäftskonten:',
            text: 'Freigabe von Großhandelsstaffeln, Verifizierung des Geschäftsprofils, Fragen zu Rechnungen und GST.',
          },
          {
            label: 'Erstattungen:',
            text: 'Starten Sie über Ihre Bestellseite oder schreiben Sie uns; Erstattungen folgen dem dokumentierten Ablauf: Anfrage → Freigabe → Bearbeitung.',
          },
          {
            label: 'Verkaufen:',
            text: 'Verkäufer-Onboarding (KYC, Kategorien, Export-Compliance) – schreiben Sie uns von Ihrer Geschäftsadresse.',
          },
        ],
      },
      {
        title: 'Antwortzeiten',
        paragraphs: [
          'Wir antworten möglichst innerhalb eines Werktags. Fragen zu Exportdokumenten und Zoll während laufender Abwicklungen können etwas länger dauern; Bestell-E-Mails beantworten wir in der Reihenfolge des Eingangs.',
        ],
      },
      {
        title: 'Eingetragene Angaben',
        paragraphs: [
          'Die auf Ihrer Rechnung ausgewiesene rechtliche Verkäuferbezeichnung, Anschrift, GSTIN und IEC sind die für Ihre Bestellung hinterlegten Angaben; sie erscheinen auf der Handelsrechnung und auf den PDF-Rechnungen für GST/Steuern, die Sie von Ihrer Bestellseite herunterladen können.',
        ],
      },
    ],
  },
  faq: {
    title: 'FAQ',
    intro: 'Schnelle Antworten zu Bestellungen, Preisen, Versand, Zoll, Zahlungen und Konten.',
    sections: [
      {
        title: 'Bestellungen und Preise',
        qa: [
          {
            q: 'Warum unterscheidet sich der Preis zwischen Produktseite und Kasse?',
            a: 'Die Produktseite zeigt Ihre Schätzung in der Anzeigewährung; die Kasse rechnet mit echten Versand-, Bearbeitungs-, Zoll- und Steuerwerten für Ihre Adresse neu. Bei Aufgabe der Bestellung werden Preis und Wechselkurs eingefroren – spätere Änderungen verändern eine aufgegebene Bestellung nie.',
          },
          {
            q: 'Was ist die Mindestbestellmenge (MOQ)?',
            a: 'Die Mindestbestellmenge – die kleinste Stückzahl, die ein Verkäufer für dieses Produkt je Bestellung akzeptiert. Sie steht auf jeder Produktseite.',
          },
          {
            q: 'Kann ich verhandeln oder in größeren Mengen kaufen?',
            a: 'Ja. Geschäftskonten können von jeder Produktseite aus eine RFQ (Kostenvoranschlag) stellen; das Trade Desk leitet sie an verifizierte Exporteure weiter und Sie erhalten versionierte Angebote, die Sie zu einer Bestellung annehmen können.',
          },
        ],
      },
      {
        title: 'Versand und Zoll',
        qa: [
          {
            q: 'Wie lange dauert die Lieferung?',
            a: 'Jedes Produkt und jedes Ziel zeigt voraussichtliche Liefertage. Exportstrecken dauern meist länger als Inlandsstrecken; die Schätzung an der Kasse nutzt die aktive Versandregel für Ihr Ziel.',
          },
          {
            q: 'Muss ich Zoll zahlen?',
            a: 'Die Abgaben bestimmt das Zielland. Wir zeigen an der Kasse eine klar gekennzeichnete Schätzung und erstellen vollständige Unterlagen (HS-Code, Handelsrechnung, Packliste), damit die Abfertigung reibungslos verläuft – wir können die Gebühren einer anderen Regierung aber weder garantieren noch vorab übernehmen.',
          },
          {
            q: 'Kann ich meine Sendung verfolgen?',
            a: 'Ja. Jede Bestellung hat eine Tracking-Seite (Bestellnummer + Ihre E-Mail) mit Frachtführer, Sendungsnummer und vollständiger Ereignis-Chronologie, einschließlich etwaiger Ausnahmen und ihrer Lösungen.',
          },
        ],
      },
      {
        title: 'Zahlungen und Erstattungen',
        qa: [
          {
            q: 'Welche Zahlungsarten funktionieren?',
            a: 'Internationale Karten sowie indische UPI, Karten und Netzbanking werden integriert; bis ein Anbieter live geht, nutzt die Kasse den manuellen Bestätigungsprozess der Plattform und Sie werden wegen der Abwicklungsdetails kontaktiert.',
          },
          {
            q: 'Wie funktionieren Erstattungen?',
            a: 'Erstattungen folgen einem dokumentierten Ablauf: Anfrage → Freigabe → Bearbeitung. Nach der Bearbeitung wird der Betrag auf Ihre ursprüngliche Zahlungsart zurückgebucht (oder manuell abgewickelt, wo der Anbieter das verlangt), und Sie erhalten eine Bestätigungs-E-Mail.',
          },
        ],
      },
      {
        title: 'Konten',
        qa: [
          {
            q: 'Brauche ich ein Konto zum Kaufen?',
            a: 'Nein – der Gastcheckout funktioniert, und Sie können jede Bestellung mit Nummer und Checkout-E-Mail verfolgen. Ein Konto ergänzt Bestellhistorie, Rechnungen, RFQs und Geschäftspreise.',
          },
          {
            q: 'Was ist ein Geschäftskonto?',
            a: 'Ein verifiziertes Käuferprofil (GSTIN und Unternehmensdaten), das Großhandelsstaffeln und das Anfragebüro freischaltet. Beantragen Sie es nach der Registrierung auf Ihrer Kontoseite.',
          },
        ],
      },
      {
        title: 'Noch offen?',
        paragraphs: [
          'Schreiben Sie an [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] oder lesen Sie die Seiten [[Export und Versand|/export-shipping]] und [[Rückgabe|/returns]].',
        ],
      },
    ],
  },
  privacy: {
    title: 'Datenschutzerklärung',
    intro: 'Was wir erheben, warum wir es nutzen, wer es sieht und Ihre Rechte.',
    updated: 'Zuletzt aktualisiert: 17. Dezember 2026.',
    sections: [
      {
        title: '1. Was wir erheben',
        items: [
          {
            label: 'Kontodaten:',
            text: 'Name, E-Mail, Telefon und (für Geschäftskonten) Firmenname, GSTIN sowie die von Ihnen angegebene Anschrift.',
          },
          {
            label: 'Bestelldaten:',
            text: 'Liefer- und Rechnungsanschriften, Bestellinhalt, Preise, Währung und Wechselkurs-Snapshot, Zahlungsreferenzen (niemals vollständige Kartennummern – Kartendaten verarbeiten die Zahlungsanbieter).',
          },
          {
            label: 'Nutzungsdaten:',
            text: 'einfache Server-Logs (IP, User-Agent, Zeitstempel) zur Missbrauchsprävention und Ratenbegrenzung.',
          },
          {
            label: 'Kommunikationsdaten:',
            text: 'E-Mails, die Sie an den Support senden, und die Benachrichtigungs-E-Mails, die wir Ihnen senden.',
          },
        ],
      },
      {
        title: '2. Wofür wir sie nutzen',
        items: [
          { text: 'Zur Auftragsabwicklung: Bearbeitung, Exportdokumentation, Versand, Lieferung und After-Sales.' },
          { text: 'Für korrekte Rechnungen (GST-/Steuerrechnungen für Indien, Handelsrechnungen für Export).' },
          {
            text: 'Zur Betrugs- und Missbrauchsprävention (Ratenbegrenzung, Webhook-Signaturprüfung, Audit-Protokolle der Bedieneraktionen).',
          },
          {
            text: 'Für Transaktions-E-Mails: Bestellbestätigungen, Versand-/Lieferupdates, Erstattungshinweise, RFQ- und Angebotsnachrichten.',
          },
        ],
        paragraphs: ['Wir verkaufen Ihre personenbezogenen Daten nicht.'],
      },
      {
        title: '3. Wer sie sieht',
        items: [
          {
            label: 'Verkäufer:',
            text: 'bei Marktplatz-Bestellungen sieht der betreffende Verkäufer Ihren Namen, Ihre Anschrift und den Bestellinhalt zur Abwicklung. Merchant-Exporter-Bestellungen wickelt Indikartz ab; Lieferantendaten bleiben intern.',
          },
          {
            label: 'Logistik und Zoll:',
            text: 'Frachtführer und Zollbehörden erhalten Anschrift, Inhalt und Wert, die für den grenzüberschreitenden Transport nötig sind.',
          },
          {
            label: 'Zahlungsanbieter:',
            text: 'den Betrag und die Bestellreferenz, die für die Zahlungseinziehung nötig sind.',
          },
          {
            label: 'Dienstleister:',
            text: 'Hosting, E-Mail-Zustellung und Suchinfrastruktur, die unter Vertrag arbeiten.',
          },
        ],
      },
      {
        title: '4. KYC- und Compliance-Dokumente',
        paragraphs: [
          'KYC-Dokumente der Verkäufer und Compliance-Zertifikate der Produkte werden privat gespeichert und sind niemals öffentlich verlinkbar; der Zugriff ist rollenbasiert, Dokumentlinks sind signiert und laufen ab. Käuferdaten, die in Compliance-Prüfungen einfließen, werden so lange aufbewahrt, wie es das Gesetz verlangt.',
        ],
      },
      {
        title: '5. Aufbewahrung',
        paragraphs: [
          'Bestell-, Rechnungs- und Zollunterlagen werden nach den indischen Steuer- und Exportvorschriften aufbewahrt. Kontodaten bleiben, solange Ihr Konto aktiv ist; Sie können die Löschung dessen verlangen, was gesetzlich nicht aufbewahrt werden muss.',
        ],
      },
      {
        title: '6. Ihre Rechte',
        paragraphs: [
          'Sie können auf Ihre personenbezogenen Daten zugreifen, sie korrigieren oder ihre Löschung verlangen sowie Ihre Einwilligung zu Marketing widerrufen (Transaktions-E-Mails sind zur Auftragsabwicklung erforderlich). Schreiben Sie an [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] – wir antworten in angemessener Frist.',
        ],
      },
      {
        title: '7. Sicherheit',
        paragraphs: [
          'HttpOnly-Session-Cookies, rollenbasierte Zugriffskontrolle, Ratenbegrenzung, signierte Links für private Dokumente, nur ergänzbare Bediener-Audit-Protokolle und Webhook-Signaturprüfung sind im Einsatz. Kein System ist vollkommen sicher; melden Sie Bedenken an die Support-Adresse.',
        ],
      },
      {
        title: '8. Änderungen',
        paragraphs: [
          'Wir veröffentlichen Änderungen auf dieser Seite mit aktualisiertem Datum. Wesentliche Änderungen, die die Nutzung bestehender Daten betreffen, teilen wir per E-Mail mit, sofern wir eine Adresse haben.',
        ],
      },
    ],
  },
  terms: {
    title: 'Nutzungsbedingungen',
    intro: 'Die Regeln für die Nutzung von Indikartz als Käufer, Verkäufer oder Lieferant.',
    updated: 'Zuletzt aktualisiert: 17. Dezember 2026.',
    sections: [
      {
        title: '1. Zu diesen Bedingungen',
        paragraphs: [
          'Indikartz ist ein aus Indien betriebener Export-Marktplatz. Diese Bedingungen regeln den Zugang zur Plattform und ihre Nutzung durch Käufer, Verkäufer und Lieferanten. Der eingetragene Verkäufer of Record Ihrer Bestellung (Indikartz oder der jeweilige Verkäufer, je nach Abwicklungsmodell auf Ihrer Rechnung) ist im Rechnungs-PDF benannt. Mit der Bestellung akzeptieren Sie diese Bedingungen.',
        ],
      },
      {
        title: '2. Konten',
        paragraphs: [
          'Sie müssen korrekte Registrierungsdaten angeben und aktuell halten. Geschäftskonten erfordern verifizierte Unternehmensangaben. Sie tragen die Verantwortung für Aktivitäten unter Ihren Zugangsdaten. Wir können Konten sperren, die für Betrug, Missbrauch oder illegalen Handel genutzt werden.',
        ],
      },
      {
        title: '3. Bestellungen und Preise',
        items: [
          {
            text: 'Produktseiten, Warenkorb und Kasse zeigen Preise, Mindestbestellmenge, Staffelregeln und Landungskosten-Schätzungen. Schätzungen zu Zöllen und Steuern sind Richtwerte und nicht garantiert – die Zollbehörden des Ziellandes legen die endgültigen Abgaben fest.',
          },
          {
            text: 'Bei Bestellaufgabe werden Preis, Währung und Wechselkurs-Snapshot eingefroren. Keine Partei darf eine aufgegebene Bestellung einseitig ändern.',
          },
          {
            text: 'Wir können eine Bestellung stornieren (mit vollständiger Rückerstattung eingezogener Beträge) bei Preisfehlern, Bestandsfehlern, Compliance-Auflagen oder Verdacht auf Betrug; Sie werden informiert.',
          },
          {
            text: 'RFQ-Angebote sind versioniert und befristet; die Annahme eines Angebots wandelt es unter den eingefrorenen Konditionen in eine Bestellung um.',
          },
        ],
      },
      {
        title: '4. Zahlung',
        paragraphs: [
          'Die Zahlung wird über den für Ihr Ziel und Ihre Währung konfigurierten Anbieter eingezogen. Eine Bestellung gilt als bestätigt, wenn die Zahlung eingezogen wurde (oder, wo Barzahlung bei Lieferung angeboten wird, wenn die Pflicht gemäß den angezeigten Lieferbedingungen erfüllt ist). Fehlgeschlagene Zahlungen lassen sich aus Ihrem Konto oder über den Support erneut versuchen.',
        ],
      },
      {
        title: '5. Versand, Zoll und Risiko',
        items: [
          {
            text: 'Lieferfenster sind Schätzungen. Exportsendungen hängen von Frachtführern und Zollabfertigung ab, die wir nicht kontrollieren.',
          },
          {
            text: 'Sie sind dafür verantwortlich, eine vollständige und korrekte Lieferanschrift zu angeben sowie die in Ihrem Land erforderlichen Importgenehmigungen zu beschaffen.',
          },
          {
            text: 'Ausnahmen (Verzögerung, Schaden, Verlust, Zollfestsetzung) werden protokolliert und bis zur Lösung bearbeitet; erhebliche Unterbrechungen werden per E-Mail mitgeteilt.',
          },
        ],
      },
      {
        title: '6. Erstattung und Storno',
        paragraphs: [
          'Erstattungen folgen dem dokumentierten Ablauf: Anfrage → Freigabe → Bearbeitung, und werden – soweit der Anbieter dies unterstützt – auf die ursprüngliche Zahlungsart zurückgebucht. Eine Stornierung vor Versand richtet sich nach der Abwicklungsstufe; nach Versand gilt die Rückgaberichtlinie.',
        ],
      },
      {
        title: '7. Zulässige Nutzung',
        paragraphs: [
          'Kein Auslesen von Daten, kein Weiterverkauf von Plattformdaten, keine Versuche, Ratenbegrenzungen oder Sicherheitskontrollen zu umgehen, keine gefälschten oder beschränkten Waren und kein Handel entgegen geltenden Exportkontroll- oder Sanktionsgesetzen. Verkäufer dürfen nur Waren anbieten, für deren Export sie verifiziert und lizenziert sind.',
        ],
      },
      {
        title: '8. Geistiges Eigentum',
        paragraphs: [
          'Plattformsoftware, Marke und Inhalte gehören Indikartz. Von Verkäufern bereitgestellte Produktlisten, Bilder und Beschreibungen bleiben Eigentum der jeweiligen Verkäufer, die der Plattform das Recht einräumen, sie für den Handel anzuzeigen.',
        ],
      },
      {
        title: '9. Haftung',
        paragraphs: [
          'Soweit gesetzlich zulässig, ist unsere gesamte Haftung für Ansprüche im Zusammenhang mit einer Bestellung auf den für diese Bestellung gezahlten Betrag begrenzt. Nichts in diesen Bedingungen schließt eine Haftung aus, die gesetzlich nicht ausgeschlossen werden darf.',
        ],
      },
      {
        title: '10. Anwendbares Recht',
        paragraphs: [
          'Diese Bedingungen richten sich nach indischem Recht; ausschließlich zuständig sind die Gerichte am eingetragenen Geschäftssitz des Verkäufers (auf Ihrer Rechnung angegeben). Streitigkeiten mit Geschäftskunden können zunächst zur einvernehmlichen Lösung an den Support gerichtet werden.',
        ],
      },
      {
        title: '11. Änderungen',
        paragraphs: [
          'Wir können diese Bedingungen aktualisieren; das oben genannte Datum steht für die aktuelle Fassung. Die weitere Nutzung nach Änderungen gilt als Zustimmung. Fragen: [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]].',
        ],
      },
    ],
  },
  returns: {
    title: 'Rückgabe und Erstattung',
    intro: 'Berechtigung, Antragstellung, Beträge und Fristen.',
    sections: [
      {
        title: 'Berechtigung',
        items: [
          {
            label: 'Defekter, beschädigter oder falscher Artikel:',
            text: 'erstattungsfähig – melden Sie innerhalb von 7 Tagen nach Zustellung mit Fotos.',
          },
          {
            label: 'Gedankenänderung:',
            text: 'bei Exportbestellungen nicht erstattungsfähig (grenzüberschreitende Rücksendelogistik ist prohibitiv teuer und die meisten Exportwaren werden auf Bestellung gefertigt). Inlandsbestellungen in Indien können innerhalb von 7 Tagen, ungeöffnet und in Originalverpackung, erstattungsfähig sein – je nach Kategorieregeln des Verkäufers.',
          },
          {
            label: 'Verderbliche, maßgefertigte und hygieneversiegelte Waren',
            text: '(viele Ayurveda- und Gewürzprodukte): endgültiger Verkauf, sofern nicht defekt.',
          },
        ],
      },
      {
        title: 'So beantragen Sie eine Erstattung',
        ordered: true,
        items: [
          {
            text: 'Schreiben Sie mit Ihrer Bestellnummer, dem Artikel (den Artikeln) und dem Grund an [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] (Fotos helfen).',
          },
          { text: 'Wir prüfen den Antrag und geben ihn frei oder lehnen ihn ab – die Entscheidung erhalten Sie per E-Mail.' },
          {
            text: 'Freigegebene Erstattungen werden auf die ursprüngliche Zahlungsart zurückgebucht (oder manuell abgewickelt, wo der Anbieter das verlangt). Nach der Bearbeitung erhalten Sie eine Bestätigungs-E-Mail.',
          },
        ],
      },
      {
        title: 'Erstattungsbeträge',
        items: [
          {
            text: 'Defekt/beschädigt/falscher Artikel: vollständige Erstattung des Artikelpreises; die Erstattung der Versandkosten hängt davon ab, wer das Problem verursacht hat.',
          },
          {
            text: 'Teil-Erstattungen (etwa eine Einheit einer Bestellung mit mehreren Einheiten) mindern nur die betroffene Bestellposition.',
          },
          {
            text: 'Erstattungen mindern den Finanzdatensatz der Bestellung und sind in Ihrer Bestellhistorie und Ihren Rechnungen sichtbar.',
          },
        ],
      },
      {
        title: 'Fristen',
        paragraphs: [
          'Prüfung des Antrags: innerhalb von 2 Werktagen. Bearbeitete Erstattung: erscheint je nach Zeitplan Ihres Anbieters auf Ihrem Kontoauszug (bei Karten meist 5–10 Werktage, bei UPI schneller). An das Zielland gezahlte Zölle können wir nicht erstatten – wir können jedoch Unterlagen bereitstellen, die Ihre Forderung bei den Zollbehörden stützen.',
        ],
      },
      {
        title: 'Ausnahmen und Streitfälle',
        paragraphs: [
          'Wird eine Sendung im Transport als verloren oder beschädigt erfasst, startet der Erstattungs- bzw. Anspruchsprozess automatisch aus dem Ausnahme-Eintrag – Sie müssen nichts nachfassen. Streitigkeiten über eine Entscheidung können Sie durch Antwort auf die Entscheidungs-E-Mail eskalieren; die [[Nutzungsbedingungen|/terms]] enthalten die Streitfallklausel.',
        ],
      },
    ],
  },
}
