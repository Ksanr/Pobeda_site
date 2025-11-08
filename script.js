// Система управления пользователями - функциональность на JavaScript

// Инициализируем приложение после загрузки DOM
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    loadUsers();
    setupEventListeners();
}

function setupEventListeners() {
    // Обработчик отправки формы
    const userForm = document.getElementById('userForm');
    if (userForm) {
        userForm.addEventListener('submit', handleFormSubmit);
    }

    // Валидация формы в реальном времени
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');

    if (nameInput) {
        nameInput.addEventListener('input', validateName);
    }

    if (emailInput) {
        emailInput.addEventListener('input', validateEmail);
    }
}

// Функции валидации формы
function validateName() {
    const nameInput = document.getElementById('name');
    const name = nameInput.value.trim();

    if (name.length < 2) {
        nameInput.classList.add('is-invalid');
        nameInput.setCustomValidity('Имя должно содержать минимум 2 символа');
        return false;
    } else {
        nameInput.classList.remove('is-invalid');
        nameInput.setCustomValidity('');
        return true;
    }
}

function validateEmail() {
    const emailInput = document.getElementById('email');
    const email = emailInput.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        emailInput.classList.add('is-invalid');
        emailInput.setCustomValidity('Пожалуйста, введите корректный email адрес');
        return false;
    } else {
        emailInput.classList.remove('is-invalid');
        emailInput.setCustomValidity('');
        return true;
    }
}

// Обработчик отправки формы
async function handleFormSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const messageDiv = document.getElementById('message');
    const submitBtn = document.getElementById('submitBtn');
    const spinner = submitBtn.querySelector('.spinner-border');

    // Валидируем форму
    const isNameValid = validateName();
    const isEmailValid = validateEmail();

    if (!isNameValid || !isEmailValid) {
        messageDiv.innerHTML = '<div class="alert alert-danger">Пожалуйста, исправьте ошибки в форме</div>';
        setTimeout(() => { messageDiv.innerHTML = ''; }, 3000);
        return;
    }

    // Показываем состояние загрузки
    submitBtn.disabled = true;
    spinner.classList.remove('d-none');
    document.getElementById('userForm').classList.add('loading-state');

    try {
        const response = await fetch('/users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, email })
        });

        const data = await response.json();

        if (response.ok) {
            messageDiv.innerHTML = '<div class="alert alert-success">Пользователь успешно добавлен!</div>';
            document.getElementById('userForm').reset();
            document.getElementById('userForm').classList.remove('loading-state');
            document.getElementById('userForm').classList.add('success-state');
            setTimeout(() => {
                document.getElementById('userForm').classList.remove('success-state');
            }, 2000);
            loadUsers();
        } else {
            messageDiv.innerHTML = `<div class="alert alert-danger">Ошибка: ${data.error}</div>`;
            document.getElementById('userForm').classList.add('error-state');
            setTimeout(() => {
                document.getElementById('userForm').classList.remove('error-state');
            }, 3000);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        messageDiv.innerHTML = `<div class="alert alert-danger">Ошибка сети: ${error.message}</div>`;
        document.getElementById('userForm').classList.add('error-state');
        setTimeout(() => {
            document.getElementById('userForm').classList.remove('error-state');
        }, 3000);
    } finally {
        // Скрываем состояние загрузки
        submitBtn.disabled = false;
        spinner.classList.add('d-none');
        document.getElementById('userForm').classList.remove('loading-state');

        // Очищаем сообщение через 3 секунды
        setTimeout(() => {
            messageDiv.innerHTML = '';
        }, 3000);
    }
}

// Загружаем всех пользователей
async function loadUsers() {
    const tableBody = document.getElementById('usersTable');
    if (!tableBody) return;

    tableBody.innerHTML = '<tr><td colspan="4" class="text-center">Загрузка пользователей...</td></tr>';
    tableBody.parentElement.parentElement.classList.add('loading-state');

    try {
        const response = await fetch('/users');
        if (!response.ok) {
            throw new Error(`HTTP ошибка! статус: ${response.status}`);
        }
        const users = await response.json();

        renderUsersTable(users);
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        showTableError(error.message);
    } finally {
        tableBody.parentElement.parentElement.classList.remove('loading-state');
    }
}

// Отображаем таблицу пользователей
function renderUsersTable(users) {
    const tableBody = document.getElementById('usersTable');

    if (users.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4" class="text-center">Пользователи не найдены</td></tr>';
        return;
    }

    tableBody.innerHTML = users.map(user => `
        <tr class="user-row">
            <td>${user.id}</td>
            <td>${escapeHtml(user.name)}</td>
            <td>${escapeHtml(user.email)}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="showUserDetails(${user.id})">
                    Просмотреть
                </button>
                <button class="btn btn-sm btn-outline-danger ms-1" onclick="deleteUser(${user.id})">
                    Удалить
                </button>
            </td>
        </tr>
    `).join('');
}

// Показываем ошибку в таблице
function showTableError(errorMessage) {
    const tableBody = document.getElementById('usersTable');
    tableBody.innerHTML = `
        <tr>
            <td colspan="4" class="text-center text-danger">
                Ошибка загрузки пользователей: ${errorMessage}
                <br><small>Убедитесь, что Flask сервер запущен на порту 5000</small>
                <br><button class="btn btn-sm btn-primary mt-2" onclick="loadUsers()">Повторить</button>
            </td>
        </tr>
    `;
}

// Показываем детали пользователя в модальном окне
async function showUserDetails(userId) {
    try {
        const response = await fetch(`/users/${userId}`);
        if (!response.ok) {
            throw new Error(`HTTP ошибка! статус: ${response.status}`);
        }
        const user = await response.json();

        displayUserModal(user);
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка загрузки информации о пользователе: ' + error.message);
    }
}

// Отображаем пользователя в модальном окне
function displayUserModal(user) {
    const userDetails = document.getElementById('userDetails');
    userDetails.innerHTML = `
        <div class="user-info">
            <p><strong>ID:</strong> ${user.id}</p>
            <p><strong>Имя:</strong> ${escapeHtml(user.name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(user.email)}</p>
            <p><strong>Зарегистрирован:</strong> Пользователь #${user.id}</p>
            <hr>
            <small class="text-muted">Нажмите вне этого окна или нажмите ESC для закрытия</small>
        </div>
    `;

    const modal = new bootstrap.Modal(document.getElementById('userModal'));
    modal.show();
}

// Функция удаления пользователя
async function deleteUser(userId) {
    if (!confirm('Вы уверены, что хотите удалить этого пользователя? Это действие нельзя отменить.')) {
        return;
    }

    try {
        const response = await fetch(`/users/${userId}`, {
            method: 'DELETE'
        });

        // Проверяем статус ответа
        if (response.ok) {
            // Пытаемся получить JSON ответ, но если его нет - это нормально
            let message = 'Пользователь успешно удален!';
            try {
                const data = await response.json();
                if (data.message) {
                    message = data.message;
                }
            } catch (jsonError) {
                // Если ответ не JSON, используем стандартное сообщение
                console.log('Ответ не в JSON формате, используем стандартное сообщение');
            }

            showNotification(message, 'success');
            loadUsers(); // Обновляем список
        } else {
            // Если статус не OK, пытаемся получить сообщение об ошибке
            let errorMessage = 'Не удалось удалить пользователя';
            try {
                const data = await response.json();
                if (data.error) {
                    errorMessage = data.error;
                }
            } catch (jsonError) {
                // Если не можем распарсить JSON, используем текст ответа
                errorMessage = await response.text();
            }
            throw new Error(errorMessage);
        }
    } catch (error) {
        console.error('Ошибка удаления пользователя:', error);
        showNotification('Ошибка удаления пользователя: ' + error.message, 'error');
    }
}

// Вспомогательная функция для экранирования HTML
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Система уведомлений
function showNotification(message, type = 'info') {
    // Удаляем существующие уведомления
    const existingNotifications = document.querySelectorAll('.alert.position-fixed');
    existingNotifications.forEach(notification => notification.remove());

    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
    `;
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    document.body.appendChild(notification);

    // Автоматически удаляем через 5 секунд
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 5000);
}

// Экспортируем функции для глобального доступа
window.loadUsers = loadUsers;
window.showUserDetails = showUserDetails;
window.deleteUser = deleteUser;