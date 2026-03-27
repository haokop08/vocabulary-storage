// Data Management
let units = JSON.parse(localStorage.getItem('units')) || [];
let currentUnitId = null;
let currentEditingUnitId = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    renderUnits();
});

// Render Units List
function renderUnits() {
    const unitsList = document.getElementById('unitsList');
    unitsList.innerHTML = '';

    if (units.length === 0) {
        unitsList.innerHTML = '<p style="color: #9ca3af; text-align: center; grid-column: 1/-1;">No units yet. Create one to start!</p>';
        return;
    }

    units.forEach(unit => {
        const unitCard = document.createElement('div');
        unitCard.className = 'unit-card';
        
        unitCard.innerHTML = `
            <div>
                <div class="unit-card-title">${unit.name}</div>
                <div class="unit-card-count">${unit.vocabularies.length} words</div>
            </div>
            <div class="unit-card-actions">
                <button class="btn-edit-unit" onclick="showEditUnitModal('${unit.id}')">✎ Edit</button>
                <button class="btn-delete-unit" onclick="deleteUnit('${unit.id}')">✕ Delete</button>
            </div>
        `;
        
        unitCard.addEventListener('click', function(e) {
            if (!e.target.closest('.btn-edit-unit') && !e.target.closest('.btn-delete-unit')) {
                openUnit(unit.id);
            }
        });
        
        unitsList.appendChild(unitCard);
    });
}

// Show Add Unit Modal
function showAddUnitModal() {
    document.getElementById('addUnitModal').style.display = 'block';
    document.getElementById('unitNameInput').focus();
}

// Create Unit
function createUnit() {
    const unitName = document.getElementById('unitNameInput').value.trim();
    
    if (!unitName) {
        alert('Please enter a unit name');
        return;
    }

    const newUnit = {
        id: Date.now().toString(),
        name: unitName,
        vocabularies: [],
        createdAt: new Date().toISOString()
    };

    units.push(newUnit);
    saveData();
    renderUnits();
    closeModal('addUnitModal');
    document.getElementById('unitNameInput').value = '';
}

// Show Edit Unit Modal
function showEditUnitModal(unitId) {
    currentEditingUnitId = unitId;
    const unit = units.find(u => u.id === unitId);
    document.getElementById('editUnitNameInput').value = unit.name;
    document.getElementById('editUnitModal').style.display = 'block';
    document.getElementById('editUnitNameInput').focus();
}

// Save Unit Edit
function saveUnitEdit() {
    const newName = document.getElementById('editUnitNameInput').value.trim();
    
    if (!newName) {
        alert('Please enter a unit name');
        return;
    }

    const unit = units.find(u => u.id === currentEditingUnitId);
    unit.name = newName;
    saveData();
    renderUnits();
    closeModal('editUnitModal');
}

// Delete Unit
function deleteUnit(unitId) {
    if (confirm('Are you sure you want to delete this unit and all its words?')) {
        units = units.filter(u => u.id !== unitId);
        saveData();
        renderUnits();
    }
}

// Open Unit
function openUnit(unitId) {
    currentUnitId = unitId;
    document.getElementById('unitsList').parentElement.parentElement.style.display = 'none';
    document.getElementById('vocabInputSection').style.display = 'block';
    renderVocabularyCards();
    document.getElementById('wordInput').focus();
}

// Back to Units
function backToUnits() {
    currentUnitId = null;
    document.getElementById('unitsList').parentElement.parentElement.style.display = 'block';
    document.getElementById('vocabInputSection').style.display = 'none';
    document.getElementById('wordInput').value = '';
}

// Add Vocabulary
function addVocabulary() {
    const word = document.getElementById('wordInput').value.trim();
    
    if (!word) {
        alert('Please enter a word');
        return;
    }

    showLoading(true);

    // Fetch from API
    Promise.all([
        fetchMeaning(word),
        fetchPronunciation(word)
    ])
    .then(([meaning, ipa]) => {
        const unit = units.find(u => u.id === currentUnitId);
        
        const newVocab = {
            id: Date.now().toString(),
            word: word,
            meaning: meaning,
            ipa: ipa,
            createdAt: new Date().toISOString()
        };

        unit.vocabularies.push(newVocab);
        saveData();
        renderVocabularyCards();
        document.getElementById('wordInput').value = '';
        document.getElementById('wordInput').focus();
        showLoading(false);
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Failed to fetch word information. Please try again.');
        showLoading(false);
    });
}

// Fetch Meaning from Free Dictionary API
function fetchMeaning(word) {
    return fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`)
        .then(res => {
            if (!res.ok) throw new Error('Word not found');
            return res.json();
        })
        .then(data => {
            if (data[0].meanings && data[0].meanings[0].definitions[0]) {
                return data[0].meanings[0].definitions[0].definition;
            }
            return 'Definition not found';
        })
        .catch(() => 'Definition not found');
}

// Fetch IPA Pronunciation
function fetchPronunciation(word) {
    return fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`)
        .then(res => {
            if (!res.ok) throw new Error('Word not found');
            return res.json();
        })
        .then(data => {
            if (data[0].phonetic) {
                return data[0].phonetic;
            } else if (data[0].phonetics && data[0].phonetics[0]) {
                return data[0].phonetics[0].text || 'IPA not available';
            }
            return 'IPA not available';
        })
        .catch(() => 'IPA not available');
}

// Render Vocabulary Cards
function renderVocabularyCards() {
    const unit = units.find(u => u.id === currentUnitId);
    const cardsContainer = document.getElementById('vocabularyCards');
    cardsContainer.innerHTML = '';

    if (!unit || unit.vocabularies.length === 0) {
        cardsContainer.innerHTML = '<p style="color: #9ca3af; text-align: center; grid-column: 1/-1;">No words added yet. Add your first word!</p>';
        return;
    }

    unit.vocabularies.forEach(vocab => {
        const card = document.createElement('div');
        card.className = 'vocab-card';
        
        card.innerHTML = `
            <div class="vocab-card-word">${vocab.word}</div>
            <div class="vocab-card-ipa">${vocab.ipa}</div>
            <div class="vocab-card-meaning">${vocab.meaning}</div>
            <div class="vocab-card-actions">
                <button class="btn-play-audio" onclick="playAudio('${vocab.word}')">🔊 Listen</button>
                <button class="btn-delete-vocab" onclick="deleteVocabulary('${vocab.id}')">✕ Delete</button>
            </div>
        `;
        
        cardsContainer.appendChild(card);
    });
}

// Delete Vocabulary
function deleteVocabulary(vocabId) {
    if (confirm('Delete this word?')) {
        const unit = units.find(u => u.id === currentUnitId);
        unit.vocabularies = unit.vocabularies.filter(v => v.id !== vocabId);
        saveData();
        renderVocabularyCards();
    }
}

// Play Audio (Text-to-Speech)
function playAudio(word) {
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
}

// Handle Enter Key
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        addVocabulary();
    }
}

// Modal Management
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
};

// Loading Indicator
function showLoading(show) {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
}

// Save Data to LocalStorage
function saveData() {
    localStorage.setItem('units', JSON.stringify(units));
}