const express = require("express");
const bodyParser = require("body-parser");
const conn = require("./db");
const app = express();
const PORT = 3009;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static("public"));

// Register Student
app.post("/register", (req, res) => {
  const { regno, name, course, year_of_study, semester, email, phone, username, password } = req.body;

  const sql = `INSERT INTO students 
    (regno, name, course, year_of_study, semester, email, phone, username, password)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  conn.query(sql, [regno, name, course, year_of_study, semester, email, phone, username, password], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send("Registration failed.");
    }
    res.send("Student registered successfully.");
  });
});

app.post('/login', (req, res) => {
  const { username, password, role } = req.body;

  if (role === 'student') {
    // check student login
    const sql = "SELECT * FROM students WHERE username = ? AND password = ?";
  conn.query(sql, [username, password], (err, studentRows) => {
    if (err || studentRows.length === 0)
      return res.status(401).send("Invalid credentials");

    const student = studentRows[0];
    // ✅ Correct redirect using student.username
    res.redirect(`/student_dashboard.html?username=${encodeURIComponent(student.username)}`);
  });

  } else if (role === 'admin') {
    // check admin login
      const { username, password } = req.body;

  const sql = "SELECT * FROM admin WHERE username = ? AND password = ?";
  conn.query(sql, [username, password], (err, rows) => {
    if (err || rows.length === 0) return res.status(401).send("Invalid admin credentials.");
    res.redirect("/admin_dashboard.html");
  });

  } else {
    res.status(400).send('Invalid role selected');
  }
});




// Enter Marks (Admin)
app.post("/enter-marks", (req, res) => {
  const { regno,yos,sem, exam_year_month, s1, s2, s3, s4, s5, status, sgpa } = req.body;
  conn.query(
    "SELECT * FROM students WHERE regno = ?",
    [regno],
    (err, rows) => {
      if (err || rows.length === 0) return res.status(400).send("Student not found.");
      const student = rows[0];
      const sql = `
        INSERT INTO results 
        (regno, course, year_of_study, semester, exam_year_month,
         subject_1, subject_2, subject_3, subject_4, subject_5, status, sgpa)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      conn.query(sql, [
        regno, student.course, yos, sem,
        exam_year_month, s1, s2, s3, s4, s5, status, sgpa
      ], (err) => {
        if (err) return res.status(500).send("Error inserting marks.");
        res.send("Marks entered.");
      });
    });
});

app.get("/student-result", (req, res) => {
  const { username, semester } = req.query;

  const sql = `SELECT students.name, students.regno, students.course, students.year_of_study, students.semester,
              results.subject_1, results.subject_2, results.subject_3, results.subject_4, results.subject_5,
              results.status, results.sgpa, results.exam_year_month
              FROM results
              JOIN students ON results.regno = students.regno
              WHERE students.username = ? AND results.semester = ?`;

  conn.query(sql, [username, semester], (err, rows) => {
    if (err) return res.status(500).send("Error fetching result");
    if (rows.length === 0) return res.send("Result not available for Semester " + semester + " for user " + username);

    const result = rows[0];

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>Student Result</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(to bottom right, #e0f7fa, #ffffff);
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
          }
          .result-container {
            background: #ffffff;
            padding: 30px 40px;
            border-radius: 12px;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
            width: 100%;
            max-width: 600px;
          }
          h2 {
            text-align: center;
            color: #00796b;
          }
          p, li {
            font-size: 16px;
            margin: 8px 0;
          }
          ul {
            padding-left: 20px;
          }
          a {
            display: inline-block;
            margin-top: 20px;
            text-decoration: none;
            background-color: #00796b;
            color: white;
            padding: 10px 20px;
            border-radius: 6px;
            text-align: center;
          }
          a:hover {
            background-color: #004d40;
          }
        </style>
      </head>
      <body>
        <div class="result-container">
          <h2>Result for Reg No: ${result.regno}</h2>
          <p><strong>Name:</strong> ${result.name}</p>
          <p><strong>Course:</strong> ${result.course}</p>
          <p><strong>Semester:</strong> ${semester}</p>
          <p><strong>Exam:</strong> ${result.exam_year_month}</p>
          <ul>
            <li><strong>Subject 1:</strong> ${result.subject_1}</li>
            <li><strong>Subject 2:</strong> ${result.subject_2}</li>
            <li><strong>Subject 3:</strong> ${result.subject_3}</li>
            <li><strong>Subject 4:</strong> ${result.subject_4}</li>
            <li><strong>Subject 5:</strong> ${result.subject_5}</li>
          </ul>
          <p><strong>Status:</strong> ${result.status}</p>
          <p><strong>SGPA:</strong> ${result.sgpa}</p>
          <a href="/student_dashboard.html?username=${username}">Back to Semesters</a>
        </div>
      </body>
      </html>
    `;

    res.send(html);
  });
});


app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

