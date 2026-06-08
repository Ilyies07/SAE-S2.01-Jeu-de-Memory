import {imageCollections} from './ImageCollection.js';
import {ApiService} from './ApiService.js';

const Difficulté = {
  1: 4,
  2: 5,  
  3: 6,
  4: 8, 
};

const Difficulté2 = { 
  1: Infinity,
  2: 10,  
  3: 5, 
  4: 2,
};

const MortSubite = { 
  1: 120,
  2: 90,
  3: 60,
  4: 30 
};

const TempsDuel = 60;

export class Game {
  /**
   * @type {number} id identifiant de la partie en cours
   */
  #id;
  /** 
   * @type {DOMManager} 
  */
  #domManager;
  /** 
   * @type {HTMLElement[]} 
  */
  #CarteRetouné = [];
  /** 
   * @type {number} 
  */
  #PairsTrouvé = 0;
  /** 
   * @type {number} 
  */
  #NombrePairs = 0;
  /** 
   * @type {boolean} 
  */
  #Verouille = false;
  /** 
   * @type {number|null} 
  */
  #TempsIntervalle = null;
  /** 
   * @type {number} 
  */
  #Secondes = 0;
  /** 
   * @type {string} 
  */
  #Mode = 'pairs';
  /** 
   * @type {number} 
  */
  #TentativesMax = Infinity;
  /** 
   * @type {number} 
  */
  #Manche = 0;
  /** 
   * @type {boolean} 
  */
  #MS = false;
  /** 
   * @type {number} 
  */
  #MSTemps = Infinity;
  /** 
   * @type {string} 
  */
  #MSType = null;
  /** 
   * @type {string} 
  */
  #Collection
  /** 
   * @type {number} 
  */
  #MinuteurIntervalle = null;
  /** 
   * @type {boolean} 
  */
  #Duel = false;
  /** 
   * @type {string} 
  */
  #DuelPseudo1 = '';
  /** 
   * @type {string} 
  */
  #DuelPseudo2 = '';
  /** 
   * @type {number} 
  */
  #DuelActif = 1;
  /** 
   * @type {[number, number]} 
  */
  #DuelTemps = [TempsDuel, TempsDuel];
  /** 
   * @type {number} 
  */
  #DuelInterval = null;
  /** 
   * @type {HTMLElement[]} 
  */
  #DuelCartes = [];
  /** 
   * @type {boolean} 
  */
  #DuelVerouille = false;
  /** 
   * @type {[number, number]} 
  */
  #ScoreDuel = [0, 0];


  /**
   * @param {DOMManager} domManager
   */
  constructor(domManager) {
    this.#domManager = domManager;
  }

  async endGame() {
    this.#ArretezMinuteur();
    this.#ArretezTemp();
    this.#ArretezDuelTemp();

    const id = this.#id;
    const nombreDePairsRestante = this.#NombrePairs - this.#PairsTrouvé;

    try {
      const result = await ApiService.updateGameResult(id, nombreDePairsRestante);
      console.log('Fin de partie:', result);
    } catch (error) {
      console.error('Error:', error);
      alert(error.message || 'Erreur lors de la fin de la partie');
    }

    this.#domManager.AfficherFormulaire();
  }

  /**
   * @param {number}  id
   * @param {number}  difficulte
   * @param {string}  collection
   * @param {string}  mode
   * @param {string}  gameMode
   * @param {string}  [pseudo2]
   */
  startGame(id, difficulte, collection, mode, gameMode, pseudo2 = '') {

    this.#id = id;
    this.#Mode = mode;
    this.#MS = gameMode === 'mort-subite';
    this.#Duel = gameMode === 'duel'
    this.#Manche = 0;
    this.#MSType = mode;
    this.#Collection = collection

    if (this.#Duel) {
      this.#DuelPseudo1 = document.querySelector('[name="pseudo"]').value.trim();
      this.#DuelPseudo2 = pseudo2;
      this.#lancerDuel(collection);
      return;
    }

    if (mode === 'pairs') {
      this.#TentativesMax = Infinity;
      this.#NombrePairs = Difficulté[difficulte] ?? Difficulté[1];
      if (this.#MS) 
        this.#MSTemps = MortSubite[difficulte] ?? Infinity;

    }
    else{
      this.#TentativesMax = Difficulté2[difficulte] ?? Difficulté2[1];
      this.#NombrePairs = 8;
    
    }

    this.#lancerManche(collection);
  }

    /**
     * Lance une nouvelle manche du jeu.
     *
     * @param {string} collection - Nom de la collection d'images à utiliser pour générer les cartes.
     *
     */
  #lancerManche(collection) {

    this.#CarteRetouné = [];
    this.#PairsTrouvé = 0;
    this.#Verouille = false;
    this.#Secondes = 0;
    this.#Manche++;

    const baseImages = imageCollections[collection];
    console.log('collection:', collection, 'baseImages:', baseImages);

    const baseImagesP = this.#Mode === 'pairs' ? baseImages.slice(0, this.#NombrePairs) : baseImages;
    const cards = this.#Mélanger([...baseImagesP, ...baseImagesP]);
    
    const pseudo = document.querySelector('[name="pseudo"]').value.trim();
    this.#domManager.AfficherGameArea(pseudo,  this.#MS ? this.#Manche : null);

    const gameBoard = document.querySelector('.game-board');
    gameBoard.classList.toggle('cols-5', cards.length > 16);

    this.#domManager.createCards(cards, this.#TentativesMax);

    if (this.#MS && this.#MSType === 'pairs'){
      this.#DemarrezMinuteur();
      this.#domManager.AfficherMinuteur();
    }
    else{
      this.#DemmarezTemp();
      this.#domManager.AfficherTemp();
    }

    document.querySelector('#abandon').addEventListener('click', () => this.endGame());

    const NouveauGameBoard = gameBoard.cloneNode(true);
    gameBoard.replaceWith(NouveauGameBoard);
    NouveauGameBoard.addEventListener('click', (e) => this.#RetournerCarte(e));
  }
    /**
     * Lance un duel entre 2 joueurs.
     *
     * @param {string} collection - Nom de la collection d'images à utiliser pour générer les cartes.
     */
  #lancerDuel(collection) {
      this.#ScoreDuel  = [0, 0];
      this.#DuelTemps  = [TempsDuel, TempsDuel];
      this.#DuelCartes = [];
      this.#DuelVerouille = false;
      this.#DuelActif = 1;
  
      const baseImages = imageCollections[collection];
      console.log('collection:', collection, 'baseImages:', baseImages);
      const baseImagesP = baseImages.slice(0, 8);

      const cards1 = this.#Mélanger([...baseImagesP, ...baseImagesP]);
      const cards2 = this.#Mélanger([...baseImagesP, ...baseImagesP]);
  
      this.#domManager.AfficherDuel(this.#DuelPseudo1, this.#DuelPseudo2);
  
      const gameBoard1 = document.querySelector('#gameBoard1');
      const gameBoard2 = document.querySelector('#gameBoard2');
  
      this.#domManager.createCards(cards1, Infinity, gameBoard1);
      this.#domManager.createCards(cards2, Infinity, gameBoard2);
  
      const NouveauGameBoard1 = gameBoard1.cloneNode(true);
      gameBoard1.replaceWith(NouveauGameBoard1);
      NouveauGameBoard1.addEventListener('click', (e) => this.#retourneCarteDuel(e, 1));
  
      const NouveauGameBoard2 = gameBoard2.cloneNode(true);
      gameBoard2.replaceWith(NouveauGameBoard2);
      NouveauGameBoard2.addEventListener('click', (e) => this.#retourneCarteDuel(e, 2));
  
      document.querySelector('#abandon-duel').addEventListener('click', () => this.endGame());

      this.#PasserMain(1);
    }


    /**
     * Lance un duel entre 2 joueurs.
     *
     * @param {string} player - Nom du joueur à qui on passe la main.
     *
     */
  #PasserMain(player) {
    this.#ArretezDuelTemp();
    this.#DuelActif = player;
    const pseudo = player === 1 ? this.#DuelPseudo1 : this.#DuelPseudo2;
    this.#domManager.AfficherJoueurActif(player, pseudo);
    this.#DemarrezDuelTemp(player);
  }

    /**
     * Indique si la manche est réussi si toutes les pairs ont été trouvés.
     *
     */
  #mancheReussie() {

    let message = `Manche ${this.#Manche} réussie !`;
    if (this.#MSType === 'pairs') {
      this.#MSTemps = Math.max(10, this.#MSTemps - 10);
      message += `\nProchain timer : ${this.#MSTemps}s`;
    }
    setTimeout(() => { alert(message + '\n\nAppuyez sur OK pour continuer.'); this.#lancerManche(this.#Collection); }, 300);
  }

  /**
   * Vérifie si les deux cartes retournées forment une paire.
   */
  #EstPairs() {
    const [a, b] = this.#CarteRetouné;
    const pareille = a.dataset.imageId === b.dataset.imageId;

    if (pareille) {
      a.classList.add('pareille');
      b.classList.add('pareille');
      this.#PairsTrouvé++;
      this.#CarteRetouné = [];
      this.#Verouille = false;

      if (this.#PairsTrouvé === this.#NombrePairs) {
        this.#ArretezTemp();
        this.#ArretezMinuteur();
        if (this.#MS) 
          this.#mancheReussie(this.#Collection);
        else{
          setTimeout(() => {
            alert('Vous avez trouvé toutes les pairs!');
            this.endGame();
          }, 300);
        }   
      }
    } 
    else {
      this.#Verouille = true;
      setTimeout(() => {
        a.classList.remove('flip');
        b.classList.remove('flip');
        this.#CarteRetouné = [];
        this.#Verouille = false;

        const TentativeAtteint = this.#ReduireCompteur(a) || this.#ReduireCompteur(b);
        if (TentativeAtteint) {
          this.#ArretezTemp();
          setTimeout(() => {
            alert(`Game Over !  Manche ${this.#Manche} - Une carte n\'a plus de tentatives.`);
            this.endGame();
          }, 100);
        }

      }, 1000);
    }
  }

  /**
   * Démarre le chronomètre.
   */
  #DemmarezTemp() {
    this.#ArretezTemp();
    this.#Secondes = 0;
    this.#TempsIntervalle = setInterval(() => {
      this.#Secondes++;
      this.#domManager.UpdateTemp(this.#Secondes);
    }, 1000);
  }

  /**
   * Arrête le chronomètre.
   */
  #ArretezTemp() {
    if (this.#TempsIntervalle !== null) {
      clearInterval(this.#TempsIntervalle);
      this.#TempsIntervalle = null;
    }
  }

    /**
     * Démarre le minuteur lorsque la partie est lancée
     */
  #DemarrezMinuteur() {
    clearInterval(this.#MinuteurIntervalle);
    let restant = this.#MSTemps;
    this.#domManager.UpdateMinuteur(restant);
    this.#MinuteurIntervalle = setInterval(() => {
      restant--;
      this.#domManager.UpdateMinuteur(restant);
      if (restant <= 0) {
        this.#ArretezTemp();
        this.#ArretezMinuteur();
        setTimeout(() => { 
        alert(`Manche ${this.#Manche} — Temps écoulé !`); 
        this.endGame(); 
      }, 100);
      }
    }, 1000);
  }

    /**
     * Arrete le minuteur
     */
  #ArretezMinuteur() {
    if (this.#MinuteurIntervalle !== null) {
      clearInterval(this.#MinuteurIntervalle);
      this.#MinuteurIntervalle = null;
    }
  }

    /**
     * Démarre le temps d'une partie de duel
     *
     * @param player
     */
  #DemarrezDuelTemp(player) {
    this.#ArretezDuelTemp();
    this.#DuelInterval = setInterval(() => {
      this.#DuelTemps[player - 1]--;
      this.#domManager.UpdateDuelTemp(player, this.#DuelTemps[player - 1]);

      if (this.#DuelTemps[player - 1] <= 0) {
        this.#ArretezDuelTemp();
        this.#FinDuel(`Temps écoulé pour ${player === 1 ? this.#DuelPseudo1 : this.#DuelPseudo2} !`);
      }
    }, 1000);
    this.#domManager.UpdateDuelTemp(player, this.#DuelTemps[player - 1]);
  }

    /**
     * Arrete le temps du duelori--i
     */
  #ArretezDuelTemp() {
    if (this.#DuelInterval !== null) {
      clearInterval(this.#DuelInterval);
      this.#DuelInterval = null;
    }
  }

  /**
   * Mélange un tableau (algorithme Fisher-Yates).
   * @param {any[]} array
   * @returns {any[]}
   */
  #Mélanger(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * Décrémente le compteur de tentatives d'une carte.
   * Retourne true si la carte est à 0 et n'est pas trouvée.
   * @param {HTMLElement} card
   * @returns {boolean}
   */
  #ReduireCompteur(card) {
    // Pas de limite en mode facile
    if (this.#TentativesMax === Infinity) return false;
 
    const compteur = card.querySelector('.compteur');
    if (!compteur) 
      return false;

    let tentatives = parseInt(compteur.textContent) - 1;
    compteur.textContent = tentatives;
 
    if (tentatives <= 0) {
      card.classList.add('epuise');
      return true;
    }
    return false;
  }

  /**
   * Gère le clic sur une carte.
   * @param {MouseEvent} e
   */
  #RetournerCarte(e) {
    const card = e.target.closest('.card');
    if (!card || this.#Verouille || card.classList.contains('flip') || card.classList.contains('pareille')) return;

    card.classList.add('flip');
    this.#CarteRetouné.push(card);

    if (this.#CarteRetouné.length === 2) {
      this.#EstPairs();
    }
  }

    /**
     * Gère le clic sur une carte en mode duel.
     *
     * @param e
     * @param boardJoueur
     */
  #retourneCarteDuel(e, boardJoueur) {

    if (boardJoueur !== this.#DuelActif) 
      return;
    if (this.#DuelVerouille) 
      return;

    const card = e.target.closest('.card');
    if (!card || card.classList.contains('flip') || card.classList.contains('pareille')) 
      return;

    card.classList.add('flip');
    this.#DuelCartes.push(card);

    if (this.#DuelCartes.length === 2) {
      this.#VerifierDuel();
    }
  }

    /**
     * Vérifie la paire en duel, met à jour le score et gère la progression de la partie.
     */

  #VerifierDuel() {

    this.#DuelVerouille = true;
    const [a, b] = this.#DuelCartes;
    const pareille = a.dataset.imageId === b.dataset.imageId;
    const player = this.#DuelActif;

    if (pareille) {
      a.classList.add('pareille');
      b.classList.add('pareille');
      this.#ScoreDuel[this.#DuelActif - 1]++;
      this.#domManager.UpdateDuelScore(this.#DuelActif, this.#ScoreDuel[this.#DuelActif - 1]);
      this.#DuelCartes = [];
      this.#DuelVerouille = false;

      if (this.#ScoreDuel[player - 1] >= 8) {
        const pseudo = player === 1 ? this.#DuelPseudo1 : this.#DuelPseudo2;
        this.#FinDuel(`${pseudo} remporte la partie`);
        return;
      }

      this.#PasserMain(player === 1 ? 2 : 1);
    } 
    
    else {
      setTimeout(() => {
        a.classList.remove('flip');
        b.classList.remove('flip');
        this.#DuelCartes = [];
        this.#DuelVerouille = false;
      }, 1000);
    }
  }

    /**
     * Affiche l'issue d'une partie (le gagnant ou égalité).
     *
     * @param message
     */
  #FinDuel(message) {
    this.#ArretezDuelTemp();
    setTimeout(() => {
      const score1 = this.#ScoreDuel[0];
      const score2 = this.#ScoreDuel[1];
      const gagnant = score1 > score2 ? this.#DuelPseudo1 : score2 > score1 ? this.#DuelPseudo2 : null;
      const resultat = gagnant ? `${gagnant} remporte la partie` : 'Égalité !';
      alert(
        `${message}\n\n` +
        `${this.#DuelPseudo1} : ${score1} paire${score1 > 1 ? 's' : ''}\n` +
        `${this.#DuelPseudo2} : ${score2} paire${score2 > 1 ? 's' : ''}\n`
        `${resultat}`

      );
      this.endGame();
    }, 300);
  }

}
