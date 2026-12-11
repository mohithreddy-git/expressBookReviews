const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

/**
 * Find books matching a case-insensitive field value asynchronously.
 * @param {'author'|'title'} field
 * @param {string} value
 * @returns {Promise<Array<object>>}
 */
function findBooksByField(field, value) {
  return new Promise((resolve, reject) => {
    const query = value.toLowerCase();
    const matches = Object.keys(books)
      .filter((isbn) => books[isbn][field].toLowerCase() === query)
      .map((isbn) => ({
        isbn,
        author: books[isbn].author,
        title: books[isbn].title,
        reviews: books[isbn].reviews
      }));

    if (matches.length > 0) {
      resolve(matches);
    } else {
      reject({ status: 404, message: `No books found with ${field} "${value}"` });
    }
  });
}

// Task 6: Register a new user
public_users.post("/register", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Unable to register user. Username and password are required." });
  }

  if (!isValid(username)) {
    return res.status(409).json({ message: "User already exists or username is invalid!" });
  }

  users.push({ username, password });
  return res.status(201).json({ message: "User successfully registered. Now you can login" });
});

// Task 1: Get the book list available in the shop
public_users.get('/', async function (req, res) {
  try {
    const allBooks = await new Promise((resolve) => resolve(books));
    return res.status(200).type('application/json').send(JSON.stringify(allBooks, null, 4));
  } catch (error) {
    return res.status(500).json({ message: "Error retrieving book list" });
  }
});

// Task 2: Get book details based on ISBN
public_users.get('/isbn/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  new Promise((resolve, reject) => {
    if (books[isbn]) {
      resolve(books[isbn]);
    } else {
      reject({ status: 404, message: `Book with ISBN ${isbn} not found` });
    }
  })
    .then((book) => res.status(200).type('application/json').send(JSON.stringify(book, null, 4)))
    .catch((err) => res.status(err.status || 500).json({ message: err.message }));
});

// Task 3: Get book details based on author
public_users.get('/author/:author', async function (req, res) {
  try {
    const booksByAuthor = await findBooksByField("author", req.params.author);
    return res.status(200).type('application/json').send(JSON.stringify({ booksbyauthor: booksByAuthor }, null, 4));
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
});

// Task 4: Get all books based on title
public_users.get('/title/:title', function (req, res) {
  findBooksByField("title", req.params.title)
    .then((booksByTitle) => res.status(200).type('application/json').send(JSON.stringify({ booksbytitle: booksByTitle }, null, 4)))
    .catch((err) => res.status(err.status || 500).json({ message: err.message }));
});

// Task 5: Get book review
public_users.get('/review/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  if (books[isbn]) {
    return res.status(200).type('application/json').send(JSON.stringify(books[isbn].reviews, null, 4));
  }
  return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
});

// ============================================================================
// Tasks 10-13: Async/Await & Promises with Axios
// ============================================================================

/**
 * Task 10: Retrieve all books using async/await with Axios.
 * @param {string} [baseUrl=BASE_URL]
 * @returns {Promise<object|null>}
 */
async function getAllBooksAsync(baseUrl = BASE_URL) {
  try {
    const response = await axios.get(`${baseUrl}/`);
    const data = response.data;
    if (!data || Object.keys(data).length === 0) {
      console.log("No books found.");
      return null;
    }
    console.log(data);
    return data;
  } catch (error) {
    console.error(
      "Error retrieving all books:",
      error.response ? error.response.data : error.message
    );
    return null;
  }
}

/**
 * Task 11: Search for book details by ISBN using Promises with Axios.
 * @param {string|number} isbn
 * @param {string} [baseUrl=BASE_URL]
 * @returns {Promise<object|null>}
 */
function getBookByISBNPromise(isbn, baseUrl = BASE_URL) {
  return axios
    .get(`${baseUrl}/isbn/${encodeURIComponent(isbn)}`)
    .then((response) => {
      const data = response.data;
      if (!data || Object.keys(data).length === 0) {
        console.log(`Book with ISBN ${isbn} not found.`);
        return null;
      }
      console.log(data);
      return data;
    })
    .catch((error) => {
      console.error(
        `Error retrieving book with ISBN ${isbn}:`,
        error.response ? error.response.data : error.message
      );
      return null;
    });
}

/**
 * Task 12: Search for book details by Author using async/await with Axios.
 * @param {string} author
 * @param {string} [baseUrl=BASE_URL]
 * @returns {Promise<object|null>}
 */
async function getBooksByAuthorAsync(author, baseUrl = BASE_URL) {
  try {
    const response = await axios.get(`${baseUrl}/author/${encodeURIComponent(author)}`);
    const data = response.data;
    if (!data || !data.booksbyauthor || data.booksbyauthor.length === 0) {
      console.log(`No books found by author "${author}".`);
      return null;
    }
    console.log(data);
    return data;
  } catch (error) {
    console.error(
      `Error retrieving books by author "${author}":`,
      error.response ? error.response.data : error.message
    );
    return null;
  }
}

/**
 * Task 13: Search for book details by Title using Promises with Axios.
 * @param {string} title
 * @param {string} [baseUrl=BASE_URL]
 * @returns {Promise<object|null>}
 */
function getBooksByTitlePromise(title, baseUrl = BASE_URL) {
  return axios
    .get(`${baseUrl}/title/${encodeURIComponent(title)}`)
    .then((response) => {
      const data = response.data;
      if (!data || !data.booksbytitle || data.booksbytitle.length === 0) {
        console.log(`No books found with title "${title}".`);
        return null;
      }
      console.log(data);
      return data;
    })
    .catch((error) => {
      console.error(
        `Error retrieving books with title "${title}":`,
        error.response ? error.response.data : error.message
      );
      return null;
    });
}

if (require.main === module) {
  (async () => {
    console.log("--- Task 10: All Books (Async/Await + Axios) ---");
    await getAllBooksAsync();

    console.log("--- Task 11: Book by ISBN 1 (Promise + Axios) ---");
    await getBookByISBNPromise(1);

    console.log("--- Task 12: Books by Author 'Chinua Achebe' (Async/Await + Axios) ---");
    await getBooksByAuthorAsync("Chinua Achebe");

    console.log("--- Task 13: Books by Title 'Things Fall Apart' (Promise + Axios) ---");
    await getBooksByTitlePromise("Things Fall Apart");
  })();
}

module.exports.general = public_users;
module.exports.getAllBooksAsync = getAllBooksAsync;
module.exports.getBookByISBNPromise = getBookByISBNPromise;
module.exports.getBooksByAuthorAsync = getBooksByAuthorAsync;
module.exports.getBooksByTitlePromise = getBooksByTitlePromise;
