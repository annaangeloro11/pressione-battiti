# Pressione & Battiti — diario personale

App per registrare manualmente pressione arteriosa e battiti cardiaci, pensata per essere usata dal telefono e installata in schermata Home. I dati restano salvati sul dispositivo (localStorage del browser): non c'è alcun server, database esterno o account richiesto.

## Come pubblicarla su GitHub Pages

1. Vai su [github.com](https://github.com) e crea un nuovo repository (es. `pressione-battiti`), pubblico.
2. Carica tutti i file di questa cartella nella root del repository:
   - `index.html`
   - `style.css`
   - `script.js`
   - `manifest.json`
   - `icon-180.png`
   - `icon-512.png`
   - `favicon-32.png`
3. Vai nelle impostazioni del repository: **Settings → Pages**.
4. In "Source" seleziona il branch `main` e la cartella `/ (root)`, poi salva.
5. Dopo circa un minuto, GitHub ti mostrerà l'indirizzo dell'app, del tipo:
   `https://tuonomeutente.github.io/pressione-battiti/`
6. Apri quel link **dal browser del telefono** (Safari su iPhone, Chrome su Android).

## Come installarla come app sul telefono

**iPhone (Safari):** apri il link → tocca l'icona di condivisione (il quadrato con la freccia) → "Aggiungi a Home".

**Android (Chrome):** apri il link → menu con i tre puntini in alto a destra → "Aggiungi a schermata Home" (o comparirà un banner automatico "Installa app").

Da quel momento avrai un'icona vera e propria, e l'app si aprirà a schermo intero senza barra degli indirizzi.

## Dati e salvataggio

- I dati vengono salvati con `localStorage`, legato al browser e al dispositivo che usi.
- Restano lì finché non cancelli manualmente i dati di navigazione di quel browser (impostazioni → privacy → cancella dati siti web). Evita quindi di usare la modalità "navigazione privata/in incognito" per l'uso quotidiano, perché in quella modalità i dati non vengono conservati alla chiusura.
- Se in futuro cambi telefono, i dati non si trasferiscono automaticamente: usa il pulsante "Esporta report PDF" per avere sempre uno storico salvato al sicuro fuori dall'app.

## Funzionalità incluse

- Inserimento manuale di sistolica, diastolica, battiti, data/ora e note.
- Dashboard con ultima misurazione, media ultimi 7 giorni e stato colorato.
- Calendario mensile con indicatore colorato nei giorni con misurazioni.
- Sezione dedicata allo storico battiti cardiaci.
- Grafici di andamento (7 giorni / 30 giorni / tutto lo storico).
- Codice colore automatico basato su range di riferimento generali (verde/giallo/rosso/blu). **Nota:** sono valori indicativi, non una diagnosi: per l'interpretazione clinica rivolgiti sempre al tuo medico.
- Esportazione PDF con grafici, statistiche e tabella completa, pronta da consegnare al medico.

## Nessuna dipendenza da installare

L'app è html/css/js puro. Le uniche librerie esterne (Chart.js per i grafici, jsPDF per l'export) vengono caricate da CDN quando apri la pagina: serve quindi una connessione internet al primo caricamento e ogni volta che generi il PDF, ma i tuoi dati restano sempre e solo sul tuo dispositivo.
