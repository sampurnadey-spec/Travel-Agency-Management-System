-- Run ONCE in phpMyAdmin (travel_agency > SQL) if you imported the database before package pictures existed.
USE travel_agency;
ALTER TABLE Tour_Package ADD COLUMN Image_Path VARCHAR(255) NULL;
