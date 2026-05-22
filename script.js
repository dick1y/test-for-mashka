let questions = [];
let currentQuestionIndex = 0;
let score = 0;

// Элементы DOM
const startScreen = document.getElementById('start-screen');
const quizBox = document.getElementById('quiz-box');
const progressEl = document.getElementById('progress');
const questionTextEl = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const quizContainer = document.getElementById('quiz');

// Функция перемешивания массива (Алгоритм Фишера-Йетса)
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 1. Запуск теста при выборе темы
async function startQuiz(jsonFile) {
    try {
        const response = await fetch(jsonFile);
        questions = await response.json();
        
        // Запоминаем, какой файл открыт прямо сейчас
        localStorage.setItem('quiz_current_file', jsonFile);
        
        // Находим элемент управления порядком вопросов
        const orderSelect = document.getElementById('orderSelect');
        
        // Если элемент есть в HTML и выбран случайный порядок — перемешиваем
        if (orderSelect && orderSelect.value === 'random') {
            shuffle(questions);
        }
        
        // Скрываем меню, показываем тест
        startScreen.style.display = 'none';
        quizBox.style.display = 'block';
        
        currentQuestionIndex = 0;
        score = 0;
        
        showQuestion();
    } catch (error) {
        quizContainer.innerHTML = '<h2>Ошибка загрузки файла тестов. Проверьте имя файла.</h2>';
        console.error(error);
    }
}

// Вспомогательная функция для продолжения замороженного теста
async function resumeQuiz(savedFile, savedIndex, savedScore) {
    try {
        const response = await fetch(savedFile);
        questions = await response.json();

        currentQuestionIndex = parseInt(savedIndex, 10);
        score = parseInt(savedScore, 10);
        
        localStorage.setItem('quiz_current_file', savedFile);

        startScreen.style.display = 'none';
        quizBox.style.display = 'block';

        showQuestion();
    } catch (error) {
        console.error("Не удалось возобновить тест:", error);
    }
}

// 2. Отображение вопроса
function showQuestion() {
    // Удаляем старые динамические кнопки (Дальше, Назад), чтобы они не дублировались
    const oldNextBtn = quizBox.querySelector('.next-btn');
    if (oldNextBtn) oldNextBtn.remove();
    
    const oldExitBtn = quizBox.querySelector('.exit-btn');
    if (oldExitBtn) oldExitBtn.remove();

    const currentQuestion = questions[currentQuestionIndex];
    
    // Обновляем прогресс и текст вопроса
    progressEl.innerText = `Вопрос ${currentQuestionIndex + 1} из ${questions.length}`;
    questionTextEl.innerText = currentQuestion.question;
    
    // Очищаем старые варианты и добавляем новые
    optionsContainer.innerHTML = '';
    currentQuestion.options.forEach((option, index) => {
        const button = document.createElement('button');
        button.className = 'option-btn';
        button.innerText = option;
        button.onclick = () => checkAnswer(index, button);
        optionsContainer.appendChild(button);
    });

    // Создаем и добавляем кнопку «Заморозить и выйти» во время ожидания ответа
    const exitBtn = document.createElement('button');
    exitBtn.className = 'exit-btn';
    exitBtn.innerText = '⏸ Заморозить и выйти в меню';
    exitBtn.onclick = freezeAndExit;
    quizBox.appendChild(exitBtn);
}

// 3. Проверка ответа
function checkAnswer(selectedIndex, clickedButton) {
    const currentQuestion = questions[currentQuestionIndex];
    const allButtons = optionsContainer.querySelectorAll('.option-btn');

    // Блокируем кнопки ответов
    allButtons.forEach(btn => btn.disabled = true);

    // Удаляем кнопку выхода, так как зафиксирован ответ текущего шага
    const exitBtn = quizBox.querySelector('.exit-btn');
    if (exitBtn) exitBtn.remove();

    if (selectedIndex === currentQuestion.correct) {
        clickedButton.classList.add('correct');
        score++;
    } else {
        clickedButton.classList.add('wrong');
        allButtons[currentQuestion.correct].classList.add('correct');
    }

    // Создаем кнопку "Дальше"
    const nextBtn = document.createElement('button');
    nextBtn.className = 'next-btn';
    nextBtn.innerText = currentQuestionIndex === questions.length - 1 ? 'Показать результат' : 'Дальше';
    nextBtn.onclick = nextQuestion;
    quizBox.appendChild(nextBtn);
}

// 4. Переход к следующему вопросу
function nextQuestion() {
    currentQuestionIndex++;
    
    // Перезаписываем текущую позицию и очки перед переходом
    localStorage.setItem('quiz_saved_file', localStorage.getItem('quiz_current_file'));
    localStorage.setItem('quiz_saved_index', currentQuestionIndex);
    localStorage.setItem('quiz_saved_score', score);

    if (currentQuestionIndex < questions.length) {
        showQuestion();
    } else {
        showResults();
    }
}

// 5. Финал
function showResults() {
    quizBox.style.display = 'none';
    clearQuizStorage();
    
    // Создаем экран результатов внутри главного контейнера
    const resultDiv = document.createElement('div');
    resultDiv.id = 'result-screen';
    resultDiv.innerHTML = `
        <div class="result-score">Тест завершен!</div>
        <p style="text-align:center; font-size: 18px; margin-bottom: 20px;">
            Вы правильно ответили на <strong>${score}</strong> из <strong>${questions.length}</strong> вопросов.
        </p>
        <button class="next-btn" onclick="location.reload()">В главное меню</button>
    `;
    quizContainer.appendChild(resultDiv);
}

// Функция заморозки прогресса (выходим, сохраняя маркеры сессии)
function freezeAndExit() {
    // Явно сохраняем состояние на текущем вопросе перед выходом
    localStorage.setItem('quiz_saved_file', localStorage.getItem('quiz_current_file'));
    localStorage.setItem('quiz_saved_index', currentQuestionIndex);
    localStorage.setItem('quiz_saved_score', score);
    
    // Добавляем специальный флаг, чтобы при перезагрузке нас не закинуло в тест принудительно,
    // а просто показало кнопку "Продолжить" в меню
    localStorage.setItem('quiz_is_frozen', 'true');
    location.reload();
}

// Вспомогательная функция очистки хранилища при завершении теста
function clearQuizStorage() {
    localStorage.removeItem('quiz_saved_file');
    localStorage.removeItem('quiz_saved_index');
    localStorage.removeItem('quiz_saved_score');
    localStorage.removeItem('quiz_current_file');
    localStorage.removeItem('quiz_is_frozen');
}

// Проверка состояния при загрузке страницы
window.addEventListener('DOMContentLoaded', () => {
    const savedFile = localStorage.getItem('quiz_saved_file');
    const savedIndex = localStorage.getItem('quiz_saved_index');
    const savedScore = localStorage.getItem('quiz_saved_score');
    const isFrozen = localStorage.getItem('quiz_is_frozen');

    if (savedFile && savedIndex !== null && savedScore !== null) {
        // ЕСЛИ тест был заморожен кнопкой "Заморозить и выйти"
        if (isFrozen === 'true') {
            // Создаем красивую кнопку продолжения старого теста прямо над выбором новых тем
            const resumeBtn = document.createElement('button');
            resumeBtn.className = 'menu-btn resume-btn';
            
            // Названия тем для отображения на кнопке
            const themeName = savedFile.includes('law') ? 'Основы права ⚖️' : 'История Грузии 📜';
            
            resumeBtn.innerHTML = `⏳ Продолжить прерванный тест<br><span style="font-size: 13px; color: #00ffff;">Тема: ${themeName} (Вопрос ${parseInt(savedIndex, 10) + 1})</span>`;
            
            resumeBtn.onclick = () => {
                localStorage.removeItem('quiz_is_frozen'); // убираем флаг заморозки, так как тест активен
                resumeQuiz(savedFile, savedIndex, savedScore);
            };
            
            // Вставляем кнопку в самое начало стартового экрана
            startScreen.insertBefore(resumeBtn, startScreen.firstChild);
        } 
        // ЕСЛИ страница обновилась случайно (F5, закрытие вкладки) — мгновенный бесшовный автозапуск
        else {
            resumeQuiz(savedFile, savedIndex, savedScore);
        }
    }
});