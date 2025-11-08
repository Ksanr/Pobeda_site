from flask import Flask, request, jsonify, g, send_from_directory
from flask_cors import CORS
import sqlite3
import os

app = Flask(__name__)
CORS(app)  # Добавляем поддержку CORS
DATABASE = 'users.db'


def get_db():
    # Получаем соединение с базой данных из контекста приложения
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row  # Возвращаем результаты в виде словаря
    return db


@app.teardown_appcontext
def close_connection(exception):
    # Закрываем соединение с БД при завершении запроса
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()


def init_db():
    # Инициализируем базу данных и создаем таблицу, если она не существует
    with app.app_context():
        db = get_db()
        db.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE
            )
        ''')
        # Добавляем тестовые данные
        try:
            db.execute('INSERT OR IGNORE INTO users (name, email) VALUES (?, ?)',
                       ('John Doe', 'john@example.com'))
            db.execute('INSERT OR IGNORE INTO users (name, email) VALUES (?, ?)',
                       ('Jane Smith', 'jane@example.com'))
            db.commit()
        except:
            pass  # Игнорируем ошибки, если данные уже существуют


# Обслуживаем статические файлы
@app.route('/')
def index():
    # Главная страница - отдаем HTML файл
    return send_from_directory('.', 'index.html')


@app.route('/<path:filename>')
def serve_static(filename):
    # Обслуживаем статические файлы (CSS, JS)
    return send_from_directory('.', filename)


# API маршруты
@app.route('/users', methods=['GET'])
def get_users():
    # Получаем список всех пользователей
    try:
        db = get_db()
        users = db.execute('SELECT * FROM users').fetchall()
        return jsonify([dict(user) for user in users])
    except Exception as e:
        return jsonify({'error': str(e)}), 500  # Ошибка сервера


@app.route('/users/<int:user_id>', methods=['GET'])
def get_user(user_id):
    # Получаем пользователя по ID
    try:
        db = get_db()
        user = db.execute('SELECT * FROM users WHERE id = ?', (user_id,)).fetchone()

        if user is None:
            return jsonify({'error': 'Пользователь не найден'}), 404  # Не найдено

        return jsonify(dict(user))
    except Exception as e:
        return jsonify({'error': str(e)}), 500  # Ошибка сервера


@app.route('/users', methods=['POST'])
def create_user():
    # Создаем нового пользователя
    try:
        data = request.get_json()

        # Проверяем обязательные поля
        if not data or 'name' not in data or 'email' not in data:
            return jsonify({'error': 'Имя и email обязательны для заполнения'}), 400  # Неверный запрос

        name = data['name'].strip()
        email = data['email'].strip()

        # Проверяем, что поля не пустые
        if not name or not email:
            return jsonify({'error': 'Имя и email не могут быть пустыми'}), 400  # Неверный запрос

        db = get_db()

        # Проверяем, существует ли пользователь с таким email
        existing_user = db.execute('SELECT id FROM users WHERE email = ?', (email,)).fetchone()
        if existing_user:
            return jsonify({'error': 'Пользователь с таким email уже существует'}), 400  # Неверный запрос

        # Создаем нового пользователя
        cursor = db.execute('INSERT INTO users (name, email) VALUES (?, ?)', (name, email))
        db.commit()

        # Возвращаем созданного пользователя
        new_user = db.execute('SELECT * FROM users WHERE id = ?', (cursor.lastrowid,)).fetchone()
        return jsonify(dict(new_user)), 201  # Успешно создано

    except Exception as e:
        return jsonify({'error': str(e)}), 500  # Ошибка сервера


# Добавляем эндпоинт для удаления пользователей
@app.route('/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    # Удаляем пользователя по ID
    try:
        db = get_db()

        # Проверяем существование пользователя
        user = db.execute('SELECT * FROM users WHERE id = ?', (user_id,)).fetchone()
        if user is None:
            return jsonify({'error': 'Пользователь не найден'}), 404  # Не найдено

        # Удаляем пользователя
        db.execute('DELETE FROM users WHERE id = ?', (user_id,))
        db.commit()

        return jsonify({'message': 'Пользователь успешно удален'}), 200  # Успешно

    except Exception as e:
        return jsonify({'error': str(e)}), 500  # Ошибка сервера


if __name__ == '__main__':
    # Инициализируем БД и запускаем приложение
    init_db()
    app.run(debug=True, port=5000)