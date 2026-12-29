-- Travel Agency Management System (CSE370)
-- Import in phpMyAdmin (Import tab). Re-importing resets all data.
DROP DATABASE IF EXISTS travel_agency;
CREATE DATABASE travel_agency CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE travel_agency;

-- EER superclass. Password_Hash is added so users can log in.
CREATE TABLE Account (
  Account_ID INT AUTO_INCREMENT PRIMARY KEY,
  Account_Status ENUM('Active','Blocked') NOT NULL DEFAULT 'Active',
  Username VARCHAR(60) NOT NULL UNIQUE,
  Phone VARCHAR(20) NOT NULL,
  Email VARCHAR(120) NOT NULL UNIQUE,
  Password_Hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- Subclasses of Account (total, disjoint)
CREATE TABLE Admin (
  Admin_ID INT PRIMARY KEY,
  FOREIGN KEY (Admin_ID) REFERENCES Account(Account_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Customer (
  Account_ID INT PRIMARY KEY,
  Address VARCHAR(200) NOT NULL,
  Passport_No VARCHAR(20) NOT NULL UNIQUE,
  Registered_On DATE NOT NULL,
  FOREIGN KEY (Account_ID) REFERENCES Account(Account_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Subclasses of Customer (total, disjoint)
CREATE TABLE New_Customer (
  Account_ID INT PRIMARY KEY,
  FOREIGN KEY (Account_ID) REFERENCES Customer(Account_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Returning_Customer (
  Account_ID INT PRIMARY KEY,
  Visit_Count INT NOT NULL DEFAULT 1,
  Loyalty_Points INT NOT NULL DEFAULT 0,
  Discount_Tier ENUM('Bronze','Silver','Gold') NOT NULL DEFAULT 'Bronze',
  FOREIGN KEY (Account_ID) REFERENCES Customer(Account_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Saved_Traveler (
  Traveler_ID INT AUTO_INCREMENT PRIMARY KEY,
  Traveler_Name VARCHAR(100) NOT NULL,
  Passport_No VARCHAR(20) NOT NULL,
  Customer_ID INT NOT NULL,
  UNIQUE (Customer_ID, Passport_No),
  FOREIGN KEY (Customer_ID) REFERENCES Customer(Account_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Saved_Payment_Method (
  SPM_ID INT AUTO_INCREMENT PRIMARY KEY,
  Method_Type ENUM('Card','bKash','Nagad','Bank Transfer') NOT NULL,
  Last_4_Digit CHAR(4) NOT NULL,
  Customer_ID INT NOT NULL,
  FOREIGN KEY (Customer_ID) REFERENCES Customer(Account_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Tour_Package (
  Package_ID INT AUTO_INCREMENT PRIMARY KEY,
  Package_Name VARCHAR(120) NOT NULL,
  Capacity INT NOT NULL CHECK (Capacity > 0),
  Price DECIMAL(10,2) NOT NULL CHECK (Price >= 0),
  Duration_Days INT NOT NULL CHECK (Duration_Days > 0),
  Admin_ID INT NOT NULL,
  Image_Path VARCHAR(255) NULL, -- picture shown to customers (uploads/packages/...)
  FOREIGN KEY (Admin_ID) REFERENCES Admin(Admin_ID)
) ENGINE=InnoDB;

-- Multivalued composite attribute "Destinations"
CREATE TABLE Tour_Package_Destination (
  Package_ID INT NOT NULL,
  Country VARCHAR(80) NOT NULL,
  Attractions VARCHAR(150) NOT NULL,
  Place_Name VARCHAR(100) NOT NULL,
  PRIMARY KEY (Package_ID, Country, Attractions, Place_Name),
  FOREIGN KEY (Package_ID) REFERENCES Tour_Package(Package_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Accommodation (
  Accommodation_ID INT AUTO_INCREMENT PRIMARY KEY,
  Hotel_Name VARCHAR(120) NOT NULL,
  Address VARCHAR(200) NOT NULL,
  Contact_No VARCHAR(20) NOT NULL,
  Star_Rating TINYINT NOT NULL CHECK (Star_Rating BETWEEN 1 AND 5),
  Room_Type VARCHAR(40) NOT NULL,
  Capacity INT NOT NULL CHECK (Capacity > 0),
  Price_Per_Night DECIMAL(10,2) NOT NULL CHECK (Price_Per_Night >= 0),
  Is_Available TINYINT(1) NOT NULL DEFAULT 1,
  Admin_ID INT NOT NULL,
  FOREIGN KEY (Admin_ID) REFERENCES Admin(Admin_ID)
) ENGINE=InnoDB;

-- M:N relationship "Located_In" from the EER diagram
CREATE TABLE Package_Accommodation (
  Package_ID INT NOT NULL,
  Accommodation_ID INT NOT NULL,
  PRIMARY KEY (Package_ID, Accommodation_ID),
  FOREIGN KEY (Package_ID) REFERENCES Tour_Package(Package_ID) ON DELETE CASCADE,
  FOREIGN KEY (Accommodation_ID) REFERENCES Accommodation(Accommodation_ID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Route_Management (
  Plate_No VARCHAR(30) PRIMARY KEY,
  Vehicle_Type VARCHAR(40) NOT NULL,
  Seat_Capacity INT NOT NULL CHECK (Seat_Capacity > 0),
  Status ENUM('Available','Maintenance','Retired') NOT NULL DEFAULT 'Available',
  Driver_Name VARCHAR(100) NOT NULL,
  Driver_Rating DECIMAL(2,1) NOT NULL CHECK (Driver_Rating BETWEEN 0 AND 5),
  Admin_ID INT NOT NULL,
  FOREIGN KEY (Admin_ID) REFERENCES Admin(Admin_ID)
) ENGINE=InnoDB;

CREATE TABLE Travel_Schedule (
  Schedule_ID INT AUTO_INCREMENT PRIMARY KEY,
  Pickup_Point VARCHAR(120) NOT NULL,
  Arrival_Time DATETIME NOT NULL,
  Departure_Time DATETIME NOT NULL,
  Package_ID INT NOT NULL,
  Plate_No VARCHAR(30) NOT NULL,
  Admin_ID INT NOT NULL,
  CHECK (Arrival_Time > Departure_Time),
  FOREIGN KEY (Package_ID) REFERENCES Tour_Package(Package_ID) ON DELETE CASCADE,
  FOREIGN KEY (Plate_No) REFERENCES Route_Management(Plate_No),
  FOREIGN KEY (Admin_ID) REFERENCES Admin(Admin_ID)
) ENGINE=InnoDB;

CREATE TABLE Booking (
  Booking_ID INT AUTO_INCREMENT PRIMARY KEY,
  Booking_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Total_Cost DECIMAL(12,2) NOT NULL,
  Num_Travelers INT NOT NULL CHECK (Num_Travelers > 0),
  Booking_Status ENUM('Pending','Confirmed','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
  Customer_ID INT NOT NULL,
  Package_ID INT NOT NULL,
  FOREIGN KEY (Customer_ID) REFERENCES Customer(Account_ID),
  FOREIGN KEY (Package_ID) REFERENCES Tour_Package(Package_ID)
) ENGINE=InnoDB;

-- Weak entity: identified by (Booking_ID, Detail_ID)
CREATE TABLE Booking_Details (
  Booking_ID INT NOT NULL,
  Detail_ID INT NOT NULL,
  Seat_No VARCHAR(10) NOT NULL,
  Accommodation_ID INT NULL,
  Traveler_ID INT NOT NULL,
  PRIMARY KEY (Booking_ID, Detail_ID),
  FOREIGN KEY (Booking_ID) REFERENCES Booking(Booking_ID) ON DELETE CASCADE,
  FOREIGN KEY (Accommodation_ID) REFERENCES Accommodation(Accommodation_ID),
  FOREIGN KEY (Traveler_ID) REFERENCES Saved_Traveler(Traveler_ID)
) ENGINE=InnoDB;

CREATE TABLE Payment (
  Payment_ID INT AUTO_INCREMENT PRIMARY KEY,
  Amount DECIMAL(12,2) NOT NULL CHECK (Amount > 0),
  Payment_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Method ENUM('Card','bKash','Nagad','Bank Transfer','Cash') NOT NULL,
  Payment_Status ENUM('Pending','Completed','Refunded','Failed') NOT NULL DEFAULT 'Completed',
  Booking_ID INT NOT NULL,
  SPM_ID INT NULL,
  FOREIGN KEY (Booking_ID) REFERENCES Booking(Booking_ID) ON DELETE CASCADE,
  FOREIGN KEY (SPM_ID) REFERENCES Saved_Payment_Method(SPM_ID) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------- Sample data ----------
INSERT INTO Account (Account_ID, Username, Phone, Email, Password_Hash) VALUES
 (1,'admin1','01700000000','admin1@travel.com','$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei'),
 (2,'rahim','01711111111','rahim@example.com','$2y$10$Qu3iHg6iBy3d1MCmzVjaBe0gnw2I/8zS.uNO64LGtMuoWp6Nvnpl6'),
 (3,'nusrat','01822222222','nusrat@example.com','$2y$10$Qu3iHg6iBy3d1MCmzVjaBe0gnw2I/8zS.uNO64LGtMuoWp6Nvnpl6'),
 (5,'Fahim','01700000001','Fahim@travel.com','$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei'),
 (6,'Sampurna','01700000002','Sampurna@travel.com','$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei'),
 (7,'Noman','01700000003','Noman@travel.com','$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei'),
 (4,'tanvir','01933333333','tanvir@example.com','$2y$10$Qu3iHg6iBy3d1MCmzVjaBe0gnw2I/8zS.uNO64LGtMuoWp6Nvnpl6');
-- The four admins (default password admin123; each admin changes it in My account)
INSERT INTO Admin VALUES (1),(5),(6),(7);
INSERT INTO Customer VALUES
 (2,'Mirpur 10, Dhaka','BD1234567','2025-03-14'),
 (3,'Agrabad, Chattogram','BD2345678','2026-01-20'),
 (4,'Zindabazar, Sylhet','BD3456789','2026-11-02');
INSERT INTO Returning_Customer VALUES (2,3,42,'Silver'),(3,1,18,'Bronze');
INSERT INTO New_Customer VALUES (4);
INSERT INTO Saved_Traveler (Traveler_ID,Traveler_Name,Passport_No,Customer_ID) VALUES
 (1,'Rahim Uddin','BD1234567',2),(2,'Salma Uddin','BD1234568',2),
 (3,'Nusrat Jahan','BD2345678',3),(4,'Tanvir Ahmed','BD3456789',4);
INSERT INTO Saved_Payment_Method (SPM_ID,Method_Type,Last_4_Digit,Customer_ID) VALUES
 (1,'Card','4242',2),(2,'bKash','1111',2),(3,'Nagad','2222',3);

INSERT INTO Tour_Package (Package_ID, Package_Name, Capacity, Price, Duration_Days, Admin_ID) VALUES
 (1,'Cox''s Bazar Beach Escape',30,12500,3,1),
 (2,'Sajek Valley Cloud Trail',20,9800,3,1),
 (3,'Sylhet Tea Garden Retreat',25,8500,2,1),
 (4,'Kathmandu and Pokhara Explorer',16,45000,6,1),
 (5,'Bangkok City and Island Break',18,68000,5,1),
 (6,'Sundarbans Mangrove Cruise',24,15000,3,1);
INSERT INTO Tour_Package_Destination (Package_ID,Country,Place_Name,Attractions) VALUES
 (1,'Bangladesh','Cox''s Bazar','Laboni Beach'),(1,'Bangladesh','Inani','Coral stone beach'),(1,'Bangladesh','Himchari','Waterfall and hills'),
 (2,'Bangladesh','Sajek','Konglak Hill'),(2,'Bangladesh','Khagrachari','Alutila Cave'),
 (3,'Bangladesh','Sreemangal','Tea estates'),(3,'Bangladesh','Jaflong','Stone river'),
 (4,'Nepal','Kathmandu','Durbar Square'),(4,'Nepal','Pokhara','Phewa Lake'),
 (5,'Thailand','Bangkok','Grand Palace'),(5,'Thailand','Pattaya','Coral Island'),
 (6,'Bangladesh','Katka','Tiger Point'),(6,'Bangladesh','Harbaria','Canopy walk');

INSERT INTO Accommodation VALUES
 (1,'Sea Pearl Resort','Inani, Cox''s Bazar','01810000001',5,'Deluxe',40,4500,1,1),
 (2,'Hotel Sea Crown','Kolatoli, Cox''s Bazar','01810000002',3,'Standard',30,1800,1,1),
 (3,'Sajek Meghpunji','Ruilui Para, Sajek','01810000003',3,'Cottage',20,1500,1,1),
 (4,'Grand Sultan','Sreemangal, Moulvibazar','01810000004',5,'Deluxe',30,5200,1,1),
 (5,'Kathmandu Guest House','Thamel, Kathmandu','+97714700800',4,'Twin',24,3500,1,1),
 (6,'Riverside Bangkok','Charoen Nakhon, Bangkok','+6621230000',4,'Deluxe',30,6000,1,1),
 (7,'MV Forest Queen','Mongla Port, Bagerhat','01810000007',3,'Cabin',24,2000,1,1);
INSERT INTO Package_Accommodation VALUES (1,1),(1,2),(2,3),(3,4),(4,5),(5,6),(6,7);

INSERT INTO Route_Management VALUES
 ('DHK-METRO-BA-11-2045','AC Coach',36,'Available','Abdul Karim',4.7,1),
 ('CTG-METRO-CHA-51-0921','Microbus',12,'Available','Jamal Hossain',4.5,1),
 ('KHAGRA-GHA-11-0007','Jeep (Chander Gari)',12,'Available','Mong Marma',4.8,1),
 ('SYL-METRO-CHA-53-1180','Microbus',14,'Maintenance','Sohel Mia',4.2,1),
 ('VSL-KHL-0042','Launch',60,'Available','Nur Islam',4.6,1);

INSERT INTO Travel_Schedule (Pickup_Point,Departure_Time,Arrival_Time,Package_ID,Plate_No,Admin_ID) VALUES
 ('Arambagh Bus Counter, Dhaka','2027-01-08 22:00','2027-01-09 07:00',1,'DHK-METRO-BA-11-2045',1),
 ('Khagrachari Bus Terminal','2027-01-15 08:00','2027-01-15 11:30',2,'KHAGRA-GHA-11-0007',1),
 ('Kamalapur, Dhaka','2027-01-22 07:00','2027-01-22 12:00',3,'CTG-METRO-CHA-51-0921',1),
 ('Mongla Ghat','2027-02-05 09:00','2027-02-05 17:00',6,'VSL-KHL-0042',1);

INSERT INTO Booking VALUES
 (1,'2026-09-05 11:20',34000,2,'Completed',2,1),
 (2,'2026-10-12 15:40',18900,1,'Completed',3,2),
 (3,'2026-12-01 10:05',30600,2,'Confirmed',2,1),
 (4,'2026-12-10 18:30',12300,1,'Pending',4,3);
INSERT INTO Booking_Details VALUES
 (1,1,'A1',2,1),(1,2,'A2',2,2),(2,1,'B1',3,3),(3,1,'A1',2,1),(3,2,'A2',2,2),(4,1,'C1',NULL,4);
INSERT INTO Payment (Amount,Payment_Date,Method,Payment_Status,Booking_ID,SPM_ID) VALUES
 (34000,'2026-09-05 11:25','Card','Completed',1,1),
 (18900,'2026-10-12 15:45','Nagad','Completed',2,3),
 (30600,'2026-12-01 10:10','bKash','Completed',3,2),
 (5000,'2026-12-10 18:35','Cash','Pending',4,NULL);
