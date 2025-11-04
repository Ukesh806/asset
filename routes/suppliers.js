import express from 'express';
const router = express.Router();

export default function createSupplierRoutes(db) {
    // Get all suppliers
    router.get('/', async (req, res) => {
        try {
            const [rows] = await db.query('SELECT * FROM suppliers ORDER BY name');
            res.json(rows);
        } catch (err) {
            console.error('Error fetching suppliers:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // Create new supplier
    router.post('/', async (req, res) => {
        try {
            const { name, email, phone, location } = req.body;
            if (!name) return res.status(400).json({ error: 'Supplier name is required' });

            const [result] = await db.query(
                'INSERT INTO suppliers (name, email, phone, location) VALUES (?, ?, ?, ?)',
                [name, email, phone, location]
            );
            res.json({ id: result.insertId, name, email, phone, location });
        } catch (err) {
            console.error('Error creating supplier:', err);
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: 'Supplier already exists' });
            }
            res.status(500).json({ error: err.message });
        }
    });

    // Update supplier
    router.put('/:id', async (req, res) => {
        try {
            const { name, email, phone, location } = req.body;
            if (!name) return res.status(400).json({ error: 'Supplier name is required' });

            await db.query(
                'UPDATE suppliers SET name = ?, email = ?, phone = ?, location = ? WHERE id = ?',
                [name, email, phone, location, req.params.id]
            );
            res.json({ id: parseInt(req.params.id), name, email, phone, location });
        } catch (err) {
            console.error('Error updating supplier:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // Delete supplier
    router.delete('/:id', async (req, res) => {
        try {
            await db.query('DELETE FROM suppliers WHERE id = ?', [req.params.id]);
            res.status(204).send();
        } catch (err) {
            console.error('Error deleting supplier:', err);
            res.status(500).json({ error: err.message });
        }
    });

    return router;
}
