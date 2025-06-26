import express from "express";
import pg from "pg";
import * as dotenv from "dotenv";
import nodemailer from "nodemailer";
import bodyParser from "body-parser";
import session from "express-session";
import { google } from "googleapis";
// Database connection configuration
const db = new pg.Client({
  user: 'postgres',    // replace with your PostgreSQL username
  host: 'localhost',        // database host
  database: 'appointment', // replace with your database name
  password: '2507', // replace with your password
  port: 5432,               // PostgreSQL default port
});
db.connect();

dotenv.config(); // Load environment variables
const app = express();
const port = 3000;
app.get("/",(req,res) => {
  res.render("index.ejs");
});

// OAuth for sending emails
const OAuth2Client = new google.auth.OAuth2(
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET,
  "https://developers.google.com/oauthplayground"
);
OAuth2Client.setCredentials({ refresh_token: process.env.REFRESH_TOKEN });

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(session({
  secret: "your-secret-key",
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Use true in production with HTTPS
}));

app.get("/doclogin",(req,res) => {
  res.render("doctor.ejs");
});
app.get("/contact",(req,res) => {
  res.render("contact.ejs");
});
app.get("/homecont",(req,res) => {
  res.render("index.ejs");
});
app.get("/homeicon",(req,res) => {
  res.render("index.ejs");
});
app.get("/registerpage",(req,res) => {
  res.render("register.ejs");
});
app.get("/checkappoint",(req,res) => {
  res.render("checkappoint.ejs",{
  });
});
app.get("/bookingsubmit",(req,res) => {
  res.render("index.ejs");
});
app.get("/Register",(req,res) => {
  res.render("register.ejs");
});

app.get("/docdash",(req,res) => {
  res.render("dochome.ejs",{
    Counts : count1,
    Approvd : count2,
    Tapproved : count4,
    Tcancled : count3,
  });
});



//doctor login page

var docuser;
var docpass;
var checkname;
var checkpass;
app.post("/dochome",async(req,res) => {
   docuser=req.body['username'];
   docpass=req.body['userpass'];
   try{
   var data=await db.query('select * from doclogin');
   var data1=await db.query('select count(serial) from booklog');
   var count1=data1.rows[0].count;
   var data2 =await db.query("SELECT COUNT(*)  FROM booklog WHERE status = 'null' ;");
   var data3=await db.query("SELECT COUNT(*)  FROM booklog WHERE status = 'Cancelled';");
   var count3=data3.rows[0].count;
   var data4=await db.query("select count(*) from booklog where status='Approved';");
   var count4=data4.rows[0].count;
   var count2=count1-count3-count4;
   const columns = {};
    data.fields.forEach(field => {
        columns[field.name] = [];
    });
  
    data.rows.forEach(row => {
       data.fields.forEach(field => {
             columns[field.name].push(row[field.name]);
          });
    });
   checkname=columns.username;
   checkpass=columns.password;
   var checkrow=columns.serial;
   for(var i=0;i<checkrow.length;i++)
   {
    if(docuser==checkname[i] && docpass==checkpass[i])
    {
      return res.render("dochome.ejs",{
        Counts : count1,
        Approvd : count2,
        Tapproved : count4,
        Tcancled : count3,
      });
    }
   }
    res.render("doctor.ejs",{
      warn : "Please enter corect username and password"
    });
   
   }
   catch(err){
    console.error('Database error:',err);

    return res.status(500).send('An error occured in processing request');
   }
});

//booking form

app.post("/BOOK", async (req, res) => {
  const Fname = req.body["fname"];
  const Phone = req.body["phone"];
  const Email = req.body["email"];
  const Date = req.body["date"];
  const Specialization = req.body["speci"];
  const Time = req.body["time"];
  const Doctor = req.body["doct"];
  
  try {
    // Fetch all records from booklog
    var data = await db.query('SELECT * FROM booklog');
    const columns = {};
    var data1=await db.query('select count(serial) from booklog');
  
   var count1=data1.rows[0].count;
   var data3=await db.query("SELECT COUNT(*)  FROM booklog WHERE status = 'Cancelled';");
   var count3=data3.rows[0].count;
   var data4=await db.query("select count(*) from booklog where status='Approved';");
   var count4=data4.rows[0].count;
   var count2=count1-count3-count4;
   var data2 = await db.query('SELECT serial FROM booklog ORDER BY serial DESC LIMIT 1');
var lastSerial = data2.rows.length > 0 ? data2.rows[0].serial : 0;  // If there's a record, get the serial, otherwise use 0

    // Organize columns into arrays
    data.fields.forEach(field => {
      columns[field.name] = [];
    });

    // Populate columns with rows data
    data.rows.forEach(row => {
      data.fields.forEach(field => {
        columns[field.name].push(row[field.name]);
      });
    });

    var temail = columns.email;  // Array of all emails in the database
    var serial = columns.serial;  // Array of all serials (not currently used in logic)

    // Check if the email already exists in the system
    if (temail.includes(Email)) {
      // Email exists, render a warning message
      return res.render("index.ejs", {
        warn: "Email already exists",  // Render the warning message
      });
    }
    if(count2<=10){
      // Email does not exist, proceed with booking
    console.log("Inserting into booklog...");

    // Insert the booking into the database
    await db.query(
      "INSERT INTO booklog (fullname, phone, email, date, time, doctor, specialization) VALUES ($1, $2, $3, $4, $5, $6, $7);",
      [Fname, Phone, Email, Date, Time, Doctor, Specialization]
    );
    console.log("Insert successful!");

    // Send confirmation email
    const appointmentNumber = "12345";  // Example variable holding the appointment number
    await sendEmail(Email, "Your booking is successful",`Your Appointment request is successful and your appointment number is ${lastSerial + 1}`);

    console.log("Email sent successfully");

    // Render the check appointment page after successful insertion
    return res.render("checkappoint.ejs");
    }else{
      res.render("index.ejs",{
        warn:"Slots are full!! try again afterwards",
      })
    }
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).send("An error occurred while processing the request");
  }
});


// //send otp for an email
// app.post("/send-otp", async (req, res) => {
//   const { email } = req.body;
//   if (!email) {
//     return res.status(400).send("Email is required.");
//   }

//   const otp = Math.floor(100000 + Math.random() * 900000).toString();
//   req.session.otp = otp;  // Store OTP in session

//   try {
//     await sendEmail(email, "OTP for verification", otp);
//     res.send("OTP sent successfully");
//   } catch (err) {
//     console.error("Error sending OTP:", err);
//     res.status(500).send("Failed to send OTP.");
//   }
// });
// //verify otp
// app.post("/verify-otp", async (req, res) => {
//   const { email, otp } = req.body;
//   if (!email || !otp) {
//     return res.status(400).send("Email and OTP are required.");
//   }

//   if (otp === req.session.otp) {
//     req.session.otpVerified = true;
//     res.send("success");
//   } else {
//     res.status(400).send("Invalid OTP");
//   }
// });

// app.post("/update",async(req,res)=>{

// });

// app.post("/submitdata", express.urlencoded({ extended: true }), async (req, res) => {
//   console.log("📩 Received data:", req.body); // Debugging log

//   const { email, fname, phone, speci, time, doct, date } = req.body;

//   if (!email || !fname || !phone || !speci || !time || !doct || !date) {
//     console.error("❌ Missing fields:", req.body);
//     return res.status(400).send("Missing required fields");
//   }

//   try {
//     // Save data to PostgreSQL (replace `appointments` with your actual table name)
//     const result = await pool.query(
//       "INSERT INTO appointments (email, fname, phone, speci, time, doct, date) VALUES ($1, $2, $3, $4, $5, $6, $7)",
//       [email, fname, phone, speci, time, doct, date]
//     );

//     console.log("✅ Appointment Saved:", result.rowCount);
//     res.send("success");
//   } catch (error) {
//     console.error("🚨 Database Error:", error);
//     res.status(500).send("error");
//   }
// });



//Register page
var Checkpin=2552;
app.post("/doclogin", (req,res)=>{
  const Name=req.body['userfullname'];
  const Phone=req.body['userphone'];
  const Email=req.body['usermail'];
  const Specialization=req.body['special'] ;
  const Password=req.body['userpass'];
  const Pin=req.body['userpin'];
  
  async function doclogin() {
    try{
      
        if(Pin==Checkpin)
        {
          await db.query("insert into  doclogin (username,password,phone,specialization,pin,email) values ($1,$2,$3,$4,$5,$6);",[Name,Password,Phone,Specialization,Pin,Email]);
          res.render("doctor.ejs");
        }
        else{
          res.render("register.ejs",{
            warn :"Please enter the correct private pin!!!"
          });
        }
      
    }catch(err){
      console.error('Database error:',err);

      return res.status(500).send('An error occured in processing request');
    }
  }
  doclogin();
  });
  
//check appointment
var Cname;
var Cphone;
var Pname;
var Pnumber;
var Pmail;
var Pstatus;
var Premark;
app.post("/appointcheck",async(req,res) => {
  const Cappointno=req.body['appointname'];

try{
  var data=await db.query('select * from booklog');
  const columns = {};
    data.fields.forEach(field => {
        columns[field.name] = [];
    });
    data.rows.forEach(row => {
      data.fields.forEach(field => {
            columns[field.name].push(row[field.name]);
         });
   });
   var Pserial=columns.serial;
   Pname=columns.fullname;
   Pnumber=columns.phone;
   Pmail=columns.email;
   Pstatus=columns.status;
   Premark=columns.remark;
   for(var i=0;i<Pname.length;i++)
    {
     if(Pserial[i]==Cappointno)
     {
       return res.render("checkappoint2.ejs",{
        PnamE : Pname[i],
        PnumbeR : Pnumber[i],
        PemaiL : Pmail[i],
        StatuS : Pstatus[i],
        Remark : Premark[i],
       });
     }
    }
    if(i==Pname.length){
      return res.render("checkappoint.ejs",{
        warn : "No appointments in this name or number"
      });
     }

}
catch(err){
  console.log("appointment number is not fetched");
 }
});


//appointment page2
var Cname;
var Cphone;
var Pname;
var Pnumber;
var Pmail;
var Pstatus;
var Premark;
app.post("/Appointlist",async(req,res) => {
  const Cappointno=req.body['appointname'];

try{
  var data=await db.query('select * from booklog');
  const columns = {};
    data.fields.forEach(field => {
        columns[field.name] = [];
    });
    data.rows.forEach(row => {
      data.fields.forEach(field => {
            columns[field.name].push(row[field.name]);
         });
   });
   var Pserial=columns.serial;
   Pname=columns.fullname;
   Pnumber=columns.phone;
   Pmail=columns.email;
   Pstatus=columns.status;
   Premark=columns.remark;
   for(var i=0;i<Pname.length;i++)
    {
     if(Pserial[i]==Cappointno)
     {
       return res.render("checkappoint2.ejs",{
        PnamE : Pname[i],
        PnumbeR : Pnumber[i],
        PemaiL : Pmail[i],
        StatuS : Pstatus[i],
        Remark : Premark[i],
       });
     }
    }
    if(i==Pname.length){
      return res.render("checkappoint.ejs",{
        warn : "No appointments in this name or number"
      });
     }

}
catch(err){
  console.log("appointment number is not fetched");
 }
});

var NaMe;
var EmAil;
var NuMber
var SpEcial;
var StAtus;
var ReMark;
var Serial;
var DAte;
var TIme;
app.get("/notify", async(req,res)=>{
try{
  var data=await db.query('select * from booklog');
  var data1=await db.query('select count(serial) from booklog');
   var data2 =await db.query("SELECT COUNT(*)  FROM booklog WHERE status ='null';");
   var count1=data1.rows[0].count;
   var data3=await db.query("SELECT COUNT(*)  FROM booklog WHERE status = 'Cancelled';");
   var count3=data3.rows[0].count;
   var data4=await db.query("select count(*) from booklog where status='Approved';");
   var count4=data4.rows[0].count;
   var count2=count1-count3-count4;
  const columns = {};
    data.fields.forEach(field => {
        columns[field.name] = [];
    });
    data.rows.forEach(row => {
      data.fields.forEach(field => {
            columns[field.name].push(row[field.name]);
         });
   });
   NaMe=columns.fullname;
   NuMber=columns.phone;
   EmAil=columns.email;
   SpEcial=columns.Specialization,
   StAtus=columns.status,
   ReMark=columns.remark;
   Serial=columns.serial;
   DAte=columns.date;
   TIme=columns.time;
   for(var i=0;i<Serial.length;i++)
   {
    if(StAtus[i]==null || ReMark[i]==null)
    {
      return res.render("dochome2.ejs",{
        s_no : Serial[i],
        PnamE : NaMe[i],
        PnumbeR : NuMber[i],
        PemaiL : EmAil[i],
        Date : DAte[i],
        Time : TIme[i],
      });
    }
   }
   if(i==Serial.length){
      return res.render('dochome.ejs',{
      DoctorName : docuser,
      DoctorPass : docpass,
      Counts : count1,
      Approvd : count2,
      Tapproved : count4,
      Tcancled : count3,
      warn : " No New Appointments ",
    });
   }

  }
catch(err){console.error('Database error:',err);
    return res.status(500).send('An error occured in processing request');
 }
});

app.post("/update_appointment", async (req, res) => {
  try {
    const { remark, approve, number1 } = req.body;

    // 🔹 Step 1: Check if the serial exists
    const result = await db.query("SELECT email FROM booklog WHERE serial = $1", [number1]);

    if (result.rows.length === 0) {
      return res.status(404).send("❌ Appointment not found.");
    }

    const email = result.rows[0].email;

    // 🔹 Step 2: Update the appointment status & remark
    await db.query(
      "UPDATE booklog SET remark = $1, status = $2 WHERE serial = $3",
      [remark, approve, number1]
    );

    // 🔹 Step 3: Get counts for dashboard stats
    const countData = await Promise.all([
      db.query("SELECT COUNT(serial) FROM booklog"), // Total
      db.query("SELECT COUNT(*) FROM booklog WHERE status = 'null'"), // Pending
      db.query("SELECT COUNT(*) FROM booklog WHERE status = 'Cancelled'"), // Cancelled
      db.query("SELECT COUNT(*) FROM booklog WHERE status = 'Approved'"), // Approved
    ]);

    const count1 = countData[0].rows[0].count;
    const count2 = countData[1].rows[0].count;
    const count3 = countData[2].rows[0].count;
    const count4 = countData[3].rows[0].count;

    // 🔹 Step 4: Send email
    await sendEmail(email, "Appointment Update", `Your appointment has been updated: ${remark}`);

    // 🔹 Step 5: Render response
    return res.render("dochome.ejs", {
      Counts: count1,
      Approvd: count2,
      Tapproved: count4,
      Tcancled: count3,
    });
  } catch (err) {
    console.error("🚨 Database error:", err);

    return res.status(500).render("dochome.ejs", {
      Counts: 0,
      Approvd: 0,
      Tapproved: 0,
      Tcancled: 0,
    });
  }
});


//appointment list for doctof;r
var a;
var b;
var c;
var d;
var e;
var f;
var g;
var h;
var i;
var j;
app.get("/Appointlist",async (req,res) => {
  try{
    var data=await db.query("select * from booklog");
    const columns = {};
    data.fields.forEach(field => {
        columns[field.name] = [];
    });
    data.rows.forEach(row => {
      data.fields.forEach(field => {
            columns[field.name].push(row[field.name]);
         });
   });
   a=columns.serial;
   b=columns.fullname;
   c=columns.phone;
   d=columns.email;
   e=columns.date;
   f=columns.time;
   g=columns.doctor;
   h=columns.specialization;
   i=columns.remark;
   j=columns.status;
   return res.render('showappointments.ejs',{
    A : a,
    B : b,
    C : d,
    D : c,
    E : g,
    F : h,
    G : e,
    H : f,
    I : j,
    J : i,
   });
  }
  catch{
    console.error('Database error:',err);

    return res.status(500).send('An error occured in processing request');
  }
  
});
app.post("/dashboard",async(req,res) => {
  try{
    var data1=await db.query('select count(serial) from booklog');
    var count1=data1.rows[0].count;
    var data2 =await db.query("SELECT COUNT(*)  FROM booklog WHERE status = 'null' ;");
    var data3=await db.query("SELECT COUNT(*)  FROM booklog WHERE status = 'Cancelled';");
    var count3=data3.rows[0].count;
    var data4=await db.query("select count(*) from booklog where status='Approved';");
    var count4=data4.rows[0].count;
    var count2=count1-count3-count4;
   res.render("dochome.ejs",{
     Counts : count1,
     Approvd : count2,
     Tapproved : count4,
     Tcancled : count3,
   });
  }
  catch{
    console.error('Database error:',err);

    return res.status(500).send('An error occured in processing request');
  }

});

app.post("/checkEmail", async (req, res) => {
  try {
    const { email } = req.body;
    const result = await db.query("SELECT * FROM signup WHERE email = $1", [email]);

    res.json({ exists: result.rows.length > 0 });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// sending email
async function sendEmail(to, subject, text) {
  try {
    const accessToken = await OAuth2Client.getAccessToken();
    if (!accessToken?.token) throw new Error("Failed to retrieve access token");

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        type: "OAuth2",
        user: process.env.USER_EMAIL,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
        accessToken: accessToken.token,
      },
      tls: {
        rejectUnauthorized: false, // ✅ Fix self-signed certificate error
      },
    });

    const mailOptions = {
      from: `College Work Management <${process.env.USER_EMAIL}>`,
      to,
      subject,
      text,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent:", result.response);
  } catch (error) {
    console.error("❌ Error sending email:", error);
  }
}



app.listen(port, () => {
  console.log('Server is running on port '+ port);
});




