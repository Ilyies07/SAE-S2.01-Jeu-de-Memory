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
  AfficherGameArea(playerName) {
    document.querySelector('.setup-form').classList.add('hidden');

    const gameArea = document.querySelector('.game-area');
    gameArea.classList.remove('hidden');

    const header = document.querySelector('.game-area-header');
    header.innerHTML = `
      <h2>Joueur : ${playerName}</h2>
      <span class="game-timer">00:00</span>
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

  /**
   * Met à jour l'affichage du chronomètre.
   * @param {number} seconds
   */
  UpdateTemp(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    document.querySelector('.game-timer').textContent = `${mm}:${ss}`;
  }
}
