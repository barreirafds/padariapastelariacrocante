-- Customer order slips print on an 8 cm receipt printer.
UPDATE business_settings
SET default_print_format = 'MM80'
WHERE default_print_format IS NULL OR default_print_format = 'A4';
