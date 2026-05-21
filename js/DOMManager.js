export class DOMManager {


  /**
   * Ajoute toutes les images d'une collection sur le gameBoard
   * @param {Image[]} images
   */
  createCards(images, tentativesMax) {
    const gameBoard = document.querySelector('.game-board');
    gameBoard.innerHTML = '';

    images.forEach(image => {
      const card = document.createElement('div');
      card.classList.add('card');
      card.dataset.imageId = image.id;

      const compteurHTML = tentativesMax === Infinity ? '': `<span class="compteur">${tentativesMax}</span>`;

      card.innerHTML = `

      ${compteurHTML}
     <div class="card-inner">
     <div class="card-front">
     <img src="./assets/images/mask1.jpg" alt="Hidden card">
     </div>
     <div class="card-back">
     <img src="${image.url}" alt="${image.name}">
     </div>
     </div>`

      gameBoard.appendChild(card);
    });
  }

    /**
   * Affiche la zone de jeu et cache le formulaire.
   * @param {string} playerName
   */
  AfficherGameArea(playerName, manche) {
    document.querySelector('.setup-form').classList.add('hidden');
    document.querySelector('.game-area').classList.remove('hidden');

    const manche_ = manche !== null ? `<span class="manche">Manche ${manche}</span>` : '';
    const minuteur = manche !== null ? `<span class="minuteur"></span>` : '';

    const gameArea = document.querySelector('.game-area');
    gameArea.classList.remove('hidden');

    const header = document.querySelector('.game-area-header');
    header.innerHTML = `
      <h2>Joueur : ${playerName}</h2>${manche_}
      <span class="game-timer">00:00</span>${minuteur}
      <button id="abandon">Abandonner</button>
    `;
  }

  /**
   * Affiche à nouveau le formulaire et cache la zone de jeu.
   */
  AfficherFormulaire() {
    document.querySelector('.setup-form').classList.remove('hidden');
    document.querySelector('.game-area').classList.add('hidden');
  }

  AfficherTemp(){
    const minuteur = document.querySelector('.minuteur')
    const chrono = document.querySelector('.game-timer')

    if(chrono)
      chrono.classList.remove('hidden');
    if(minuteur)
      minuteur.classList.add('hidden');
  }


  AfficherMinuteur(){
    const minuteur = document.querySelector('.minuteur')
    const chrono = document.querySelector('.game-timer')

    if(chrono)
      chrono.classList.add('hidden');
    if(minuteur)
      minuteur.classList.remove('hidden');
  }

  /**
   * Met à jour l'affichage du chronomètre.
   * @param {number} seconds
   */
  UpdateTemp(secondes) {
    const mm = String(Math.floor(secondes / 60)).padStart(2, '0');
    const ss = String(secondes % 60).padStart(2, '0');
    document.querySelector('.game-timer').textContent = `${mm}:${ss}`;
  }

  UpdateMinuteur(secondes) {
    const element = document.querySelector('.minuteur');
    if (element) element.textContent = `⏱ ${secondes}s`;
  }


}
