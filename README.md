# Brightpath Grades And Goals

Nota: nel workspace non esiste alcun progetto precedente; l'utente ha scelto di creare MySchool Premium come nuovo progetto. Le indicazioni su "progetto esistente / non ricreare / non cancellare dati" valgono quindi per il progetto che crei, da qui in avanti.

Voglio un'applicazione scolastica premium, completa, intelligente e realmente funzionante. Ottimizza lo sviluppo per evitare operazioni inutili, duplicazioni e consumo eccessivo di crediti. Analizza prima il progetto esistente e implementa tutto in un'unica soluzione coerente, riutilizzando componenti, database e funzionalità già presenti. Non ricreare l'applicazione da zero e non cancellare i dati esistenti.

1. CONFIGURAZIONE SCOLASTICA

Imposta inizialmente:

- Scuola: Istituto Italo Calvino.
- Sede: Via Borzoli, Genova.
- Classe: 1GII.
- Anno scolastico: 2026/2027.
- Anno: prima superiore.
- Sito: https://calvino.edu.it/
- Orario: https://calvino.edu.it/orario/

Recupera, se accessibili, le materie e l'orario ufficiale della 1GII. Se non riesci a recuperarli, permetti l'importazione di PDF o l'inserimento manuale. Non inventare dati.

2. SISTEMA DEI VOTI

Imposta obbligatoriamente:

- Voto minimo: 1.
- Voto massimo: 10.
- Consentire decimali: 1,5 – 4,5 – 6,25 – 7,5 ecc.
- Non consentire voti inferiori a 1 o superiori a 10.

Per ogni voto registra materia, data, tipologia (scritto, orale, pratico), peso e note.

Calcola automaticamente:

- Media aritmetica.
- Media ponderata.
- Media per materia.
- Media generale.
- Media per quadrimestre.

3. DASHBOARD

Mostra in tempo reale:

- Media generale.
- Numero di materie.
- Materie sufficienti e insufficienti.
- Materie gravemente insufficienti.
- Numero totale dei voti.
- Media migliore e peggiore.
- Percentuale delle presenze.
- Ore di assenza consumate e rimanenti.
- Prossime verifiche.
- Rischio scolastico.
- Obiettivi da raggiungere.

4. CALCOLATORE INTELLIGENTE DELLE INSUFFICIENZE

Quando una materia ha una media inferiore a 6, calcola automaticamente il voto necessario nella prossima verifica per raggiungere la sufficienza.

Permetti di simulare voti da 1 a 10.

Mostra:

- Media attuale.
- Obiettivo 6.
- Obiettivo 6,5.
- Obiettivo 7.
- Obiettivo 8.
- Voto necessario nella prossima verifica.
- Nuova media con ogni possibile voto.
- Numero di voti necessari per recuperare.

Supporta medie ponderate e voti con decimali.

Se non è matematicamente possibile raggiungere l'obiettivo con un solo voto, spiegalo e calcola le combinazioni di voti futuri necessarie.

5. SIMULATORE DEI VOTI

Permetti di simulare più voti futuri senza salvarli realmente.

Esempi:

- Se prendo 8 in matematica, quanto diventa la media?
- Se prendo 5 in italiano, quanto scende?
- Se prendo 7 e 8, recupero?
- Quanto diventa la media generale?

6. CONTROLLO DELLE ASSENZE

Imposta inizialmente un limite configurabile del 25%.

Mostra:

- Monte ore annuale.
- Ore di lezione svolte.
- Ore di assenza.
- Percentuale consumata.
- Percentuale disponibile.
- Ore rimanenti.
- Giorni equivalenti.
- Percentuale di frequenza.

Permetti di registrare assenze intere, parziali, ritardi e uscite anticipate, distinguendo le diverse tipologie.

Usa l'orario della 1GII per stimare il monte ore, ma consenti di inserire il monte ore ufficiale e correggere i dati.

Verifica le regole applicabili e le eventuali deroghe. Non considerare il 25% come garanzia automatica di ammissione.

Aggiungi avvisi verdi, gialli, arancioni e rossi.

7. ANALISI PROMOZIONE E BOCCIATURA

Crea una sezione che analizzi:

- Tutte le materie.
- Tutte le medie.
- Numero di insufficienze.
- Gravità delle insufficienze.
- Andamento dei voti.
- Assenze.
- Verifiche future.
- Criteri scolastici disponibili.

Mostra la situazione attuale, le materie a rischio, le possibilità di recupero e una stima orientativa della situazione finale.

Non inventare percentuali di promozione o bocciatura. Se non ci sono dati sufficienti, dichiaralo chiaramente. La decisione ufficiale spetta al consiglio di classe.

8. RICERCA INTERNET E REGOLE SCOLASTICHE

Integra una vera ricerca web tramite backend.

Cerca informazioni aggiornate su:

- Promozione e bocciatura.
- Normativa scolastica italiana.
- Scrutini.
- Insufficienze.
- Recupero dei debiti.
- Validità dell'anno scolastico.
- Limiti e deroghe delle assenze.
- Regolamento dell'Istituto Italo Calvino.
- PTOF e criteri di valutazione.

Dai priorità a MIM, Normattiva, Gazzetta Ufficiale e sito ufficiale della scuola.

Mostra link, fonti e date quando disponibili. Distingui sempre le norme nazionali dai regolamenti scolastici.

La ricerca deve essere reale, non simulata.

9. ANALISI COMPLETA CON AI

Crea un pulsante ANALIZZA LA MIA SITUAZIONE ADESSO.

Quando lo premo, l'assistente deve leggere i miei dati, calcolare tutte le medie, identificare le insufficienze, calcolare i voti necessari per recuperare, analizzare le assenze e consultare le informazioni ufficiali disponibili.

Genera un rapporto con:

- Come sto andando.
- Quante materie sono insufficienti.
- Quali devo recuperare prima.
- Quanto devo prendere nelle prossime verifiche.
- Quante ore di assenza rimangono.
- Quali sono i rischi.
- Come posso migliorare.

10. PIANO DI STUDIO INTELLIGENTE

Crea un piano automatico per migliorare:

- Materie da studiare.
- Priorità.
- Ore di studio consigliate.
- Obiettivi settimanali.
- Voti da raggiungere.
- Verifiche imminenti.

Aggiorna il piano dopo ogni nuovo voto.

11. CALENDARIO E NOTIFICHE

Crea un calendario con verifiche, interrogazioni, compiti, progetti e scadenze.

Aggiungi promemoria e notifiche per gli eventi imminenti e per le materie insufficienti.

12. STATISTICHE AVANZATE

Inserisci grafici per:

- Evoluzione delle medie.
- Andamento mensile.
- Confronto tra materie.
- Progressi.
- Insufficienze recuperate.
- Previsione di fine anno.
- Frequenza scolastica.

13. PAGELLA SIMULATA

Genera una pagella digitale con tutte le materie, medie, voti ipotizzati, insufficienze e media generale.

Permetti l'esportazione PDF. Indica chiaramente che è una simulazione personale e non una pagella ufficiale.

14. ASSISTENTE AI

Integra un chatbot collegato ai dati reali dell'applicazione.

Deve rispondere a:

- Come sto andando a scuola?
- Quanto devo prendere in matematica?
- Come recupero una materia?
- Rischio la bocciatura?
- Quante ore di assenza mi rimangono?
- Quale materia devo migliorare?
- Quali verifiche ho questa settimana?

Non inventare dati e distingui sempre i calcoli matematici dalle previsioni.

15. DESIGN E NAVIGAZIONE

Crea un'interfaccia premium, moderna e responsive, con tema chiaro e scuro, animazioni fluide, grafici e menu laterale.

Sezioni:
Dashboard, Voti, Materie, Medie, Recupero, Simulatore, Assenze, Rischio promozione, Piano di studio, Calendario, Statistiche, Pagella, Assistente AI, Impostazioni.

16. DATABASE E FUNZIONAMENTO

Utilizza il database esistente oppure Supabase se non è già configurato.

Prevedi:

- Account personale.
- Salvataggio permanente.
- Privacy dei dati.
- Backup.
- Esportazione PDF.
- Modifica ed eliminazione dei dati.
- API AI sicure.
- Ricerca web reale tramite backend.

Non esporre chiavi API nel frontend.

17. OTTIMIZZAZIONE DELLO SVILUPPO

IMPORTANTE:

- Sviluppa tutte le funzionalità in modo coerente.
- Riutilizza i componenti esistenti.
- Evita duplicazioni.
- Non eseguire ricerche o modifiche inutili.
- Non creare pulsanti che non funzionano.
- Non usare dati finti per simulare funzionalità reali.
- Verifica tutti i calcoli.
- Mantieni tutti i dati esistenti.
- Correggi eventuali errori prima di concludere.

Se una funzionalità richiede una chiave API o un servizio esterno non configurato, prepara l'integrazione e indica chiaramente cosa manca.

RISULTATO FINALE:

Voglio un'applicazione MySchool Premium realmente funzionante, che mi permetta di controllare tutta la mia situazione scolastica, sapere quanto devo prendere per recuperare ogni insufficienza, monitorare le assenze e capire cosa devo migliorare per aumentare le mie possibilità di essere promosso.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9bb316fb-a0da-49e9-8876-2e3addc6950a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
