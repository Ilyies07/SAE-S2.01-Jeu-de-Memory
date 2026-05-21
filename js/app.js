import {DOMManager} from './DOMManager.js';
import {Game} from './Game.js';
import {ApiService} from './ApiService.js';

const domManager = new DOMManager();
const game = new Game(domManager);


document.querySelector('.game-form').addEventListener('submit', async function (event) {
  event.preventDefault();
  
  const pseudo = document.querySelector('[name="pseudo"]').value.trim();
  const difficulty = parseInt(document.querySelector('[name="difficulty"]').value);
  const collection = document.querySelector('[name="collection"]').value;
  const mode = document.querySelector('[name="mode"]').value;
  const gameMode   = document.querySelector('[name="game-mode"]').value;


  try {
    // Todo Spécifier les paramètres de createGame()
    const data = await ApiService.createGame(pseudo, difficulty);
    console.log('Success:', data, data.id);
    game.startGame(data.id, difficulty, collection, mode, gameMode);
  } catch (error) {
    console.error('Error:', error);
    alert(error.message || 'Erreur lors de la création de la partie');
  }
});
