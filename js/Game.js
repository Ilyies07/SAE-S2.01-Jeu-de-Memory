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
   * @param {DOMManager} domManager
   */
  constructor(domManager) {
    this.#domManager = domManager;
  }

  async endGame() {
    this.#ArretezMinuteur();
    this.#ArretezTemp();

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
   * Start a new game.
   * @param {number} id - The game ID.
   * @param {number} difficulte - Niveau de difficulté (1, 2 ou 3).
   * @param {string} collection - Nom de la collection d'images.
   */
  startGame(id, difficulte, collection, mode, gameMode) {

    this.#id = id;
    this.#Mode = mode;
    this.#MS = gameMode === 'mort-subite';
    this.#Manche = 0;
    this.#MSType = mode;
    this.#Collection = collection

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
        alert(`💀 Game Over ! Manche ${this.#Manche} — Temps écoulé !`); 
        this.endGame(); 
      }, 100);
      }
    }, 1000);
  }

  #ArretezMinuteur() {
    if (this.#MinuteurIntervalle !== null) {
      clearInterval(this.#MinuteurIntervalle);
      this.#MinuteurIntervalle = null;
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

}
