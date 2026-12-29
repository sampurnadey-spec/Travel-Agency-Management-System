-- Optional: run in phpMyAdmin (travel_agency > SQL) if you already imported and only admin1 exists.
-- Adds Fahim, Sampurna and Noman as admins (password admin123 until they change it).
USE travel_agency;
INSERT INTO Account (Username, Phone, Email, Password_Hash) VALUES
 ('Fahim', '01700000001', 'Fahim@travel.com', '$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei'),
 ('Sampurna', '01700000002', 'Sampurna@travel.com', '$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei'),
 ('Noman', '01700000003', 'Noman@travel.com', '$2y$10$.UV9.CDlDzXh.ln763FFXO6tYbtMf.S9hLnW7ExuQbg3.klESBzei');
INSERT INTO Admin (Admin_ID) SELECT Account_ID FROM Account WHERE Email IN ('Fahim@travel.com','Sampurna@travel.com','Noman@travel.com');
