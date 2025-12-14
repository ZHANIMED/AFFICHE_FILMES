// Configuration de l'API TMDb
const TMDB_API_KEY = '810a7f47235dd460700558cc1c061a9e'; // Remplacez par votre clé API
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

// État de l'application
let allMovies = [];
let filteredMovies = [];
let genresList = []; // Liste des genres disponibles
let currentSort = 'none'; // 'none', 'rating-asc', 'rating-desc'
let currentGenre = 'all'; // 'all' ou l'ID du genre

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
});

// Fonction d'initialisation
async function initializeApp() {
  createHTMLStructure();
  setupEventListeners();
  await fetchPopularMovies();
}

// Création de la structure HTML
function createHTMLStructure() {
  const root = document.getElementById('root');
  root.innerHTML = `
    <header class="vibeflix-header">
      <h1 id="app-title" class="vibeflix-title">VibeFlix</h1>
    </header>
    
    <div class="vibeflix-controls-container">
      <div class="vibeflix-search-container">
        <input 
          type="text" 
          id="search-input" 
          class="vibeflix-search-input" 
          placeholder="Rechercher des films..."
          aria-label="Rechercher des films"
        />
      </div>
      
      <div class="vibeflix-filters-container">
        <select id="sort-select" class="vibeflix-select" aria-label="Trier les films">
          <option value="none">Trier par...</option>
          <option value="rating-desc">Note : Du plus élevé au plus bas</option>
          <option value="rating-asc">Note : Du plus bas au plus élevé</option>
        </select>
        
        <select id="genre-select" class="vibeflix-select" aria-label="Filtrer par genre">
          <option value="all">Tous les genres</option>
        </select>
      </div>
    </div>
    
    <div id="movies-grid" class="vibeflix-grid"></div>
    
    <div id="loading-message" style="text-align: center; padding: 2rem; color: var(--muted-foreground); display: none;">
      Chargement des films...
    </div>
    
    <div id="error-message" style="text-align: center; padding: 2rem; color: var(--destructive); display: none;">
    </div>
  `;
}

// Configuration des écouteurs d'événements
function setupEventListeners() {
  setTimeout(() => {
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const genreSelect = document.getElementById('genre-select');
    
    if (searchInput) {
      searchInput.addEventListener('input', handleSearch);
    }
    
    if (sortSelect) {
      sortSelect.addEventListener('change', handleSortChange);
    }
    
    if (genreSelect) {
      genreSelect.addEventListener('change', handleGenreChange);
    }
  }, 0);
}

// Gestion de la recherche
function handleSearch(event) {
  applyFiltersAndSort();
}

// Gestion du changement de tri
function handleSortChange(event) {
  currentSort = event.target.value;
  applyFiltersAndSort();
}

// Gestion du changement de genre
function handleGenreChange(event) {
  currentGenre = event.target.value;
  applyFiltersAndSort();
}

// Application des filtres et du tri
function applyFiltersAndSort() {
  let movies = [...allMovies];
  
  // Filtrage par recherche
  const searchInput = document.getElementById('search-input');
  if (searchInput && searchInput.value.trim() !== '') {
    const searchTerm = searchInput.value.toLowerCase().trim();
    movies = movies.filter(movie => 
      movie.title.toLowerCase().includes(searchTerm)
    );
  }
  
  // Filtrage par genre
  if (currentGenre !== 'all') {
    const genreId = parseInt(currentGenre);
    movies = movies.filter(movie => 
      movie.genre_ids && movie.genre_ids.includes(genreId)
    );
  }
  
  // Tri par note
  if (currentSort === 'rating-desc') {
    movies.sort((a, b) => {
      const ratingA = a.vote_average || 0;
      const ratingB = b.vote_average || 0;
      return ratingB - ratingA;
    });
  } else if (currentSort === 'rating-asc') {
    movies.sort((a, b) => {
      const ratingA = a.vote_average || 0;
      const ratingB = b.vote_average || 0;
      return ratingA - ratingB;
    });
  }
  
  filteredMovies = movies;
  displayMovies(movies);
}

// Récupération des films populaires depuis l'API TMDb
async function fetchPopularMovies() {
  const loadingMessage = document.getElementById('loading-message');
  const errorMessage = document.getElementById('error-message');
  const moviesGrid = document.getElementById('movies-grid');
  
  try {
    loadingMessage.style.display = 'block';
    errorMessage.style.display = 'none';
    moviesGrid.innerHTML = '';
    
    // Récupérer les genres et les films en parallèle
    const [genresResponse, moviesResponse] = await Promise.all([
      fetch(`${TMDB_BASE_URL}/genre/movie/list?api_key=${TMDB_API_KEY}&language=fr-FR`),
      fetch(`${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&language=fr-FR&page=1`)
    ]);
    
    if (!moviesResponse.ok) {
      throw new Error(`Erreur HTTP: ${moviesResponse.status}`);
    }
    
    const moviesData = await moviesResponse.json();
    allMovies = moviesData.results;
    
    // Récupérer et stocker les genres si la requête a réussi
    if (genresResponse.ok) {
      const genresData = await genresResponse.json();
      if (genresData.genres && Array.isArray(genresData.genres)) {
        genresList = genresData.genres;
        populateGenreSelect();
      }
    }
    
    filteredMovies = allMovies;
    displayMovies(allMovies);
    loadingMessage.style.display = 'none';
    
  } catch (error) {
    console.error('Erreur lors de la récupération des films:', error);
    loadingMessage.style.display = 'none';
    errorMessage.style.display = 'block';
    errorMessage.textContent = `Erreur: ${error.message}. Vérifiez votre clé API TMDb.`;
  }
}

// Remplir le sélecteur de genres
function populateGenreSelect() {
  const genreSelect = document.getElementById('genre-select');
  if (!genreSelect || !genresList.length) return;
  
  // Vider les options existantes (sauf "Tous les genres")
  genreSelect.innerHTML = '<option value="all">Tous les genres</option>';
  
  // Ajouter les genres triés par nom
  const sortedGenres = [...genresList].sort((a, b) => a.name.localeCompare(b.name));
  sortedGenres.forEach(genre => {
    const option = document.createElement('option');
    option.value = genre.id;
    option.textContent = genre.name;
    genreSelect.appendChild(option);
  });
}

// Affichage des films dans la grille
function displayMovies(movies) {
  const moviesGrid = document.getElementById('movies-grid');
  
  if (movies.length === 0) {
    moviesGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--muted-foreground);">
        Aucun film trouvé.
      </div>
    `;
    return;
  }
  
  moviesGrid.innerHTML = movies.map((movie, index) => {
    const posterPath = movie.poster_path 
      ? `${TMDB_IMAGE_BASE_URL}${movie.poster_path}`
      : 'https://via.placeholder.com/500x750/1a1a1a/d4af37?text=Image+non+disponible';
    
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
    
    return `
      <div 
        id="movie-${movie.id}" 
        class="vibeflix-movie-card" 
        style="animation-delay: ${index * 50}ms;"
        role="button"
        tabindex="0"
        aria-label="Film: ${movie.title}, Note: ${rating}"
      >
        <img 
          src="${posterPath}" 
          alt="Affiche de ${movie.title}"
          class="vibeflix-movie-poster"
          loading="lazy"
          onerror="this.src='https://via.placeholder.com/500x750/1a1a1a/d4af37?text=Image+non+disponible'"
        />
        <div class="vibeflix-movie-content">
          <h3 class="vibeflix-movie-title">${movie.title}</h3>
          <div id="rating-${movie.id}" class="vibeflix-movie-rating">
            ${rating}
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  // Ajout des écouteurs d'événements pour l'accessibilité clavier
  movies.forEach(movie => {
    const card = document.getElementById(`movie-${movie.id}`);
    if (card) {
      card.addEventListener('click', () => {
        console.log('Film sélectionné:', movie.title);
        // Vous pouvez ajouter ici une fonction pour afficher les détails du film
      });
      
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.click();
        }
      });
    }
  });
}



