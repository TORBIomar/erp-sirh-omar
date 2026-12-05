INSERT INTO departments (code, name, description) VALUES
    ('FIN', 'Finance & Comptabilité', 'Comptabilité générale, trésorerie, budgets et clôtures mensuelles'),
    ('OPS', 'Opérations', 'Coordination de la production et suivi des flux opérationnels'),
    ('IT', 'Systèmes d''Information', 'Infrastructure, support technique et développement interne'),
    ('MKT', 'Marketing & Communication', 'Campagnes, communication externe et gestion des réseaux sociaux'),
    ('VTE', 'Ventes', 'Prospection, gestion des clients et suivi des objectifs commerciaux'),
    ('ACH', 'Achats', 'Négociation fournisseurs et gestion des commandes'),
    ('LOG', 'Logistique', 'Gestion des stocks, expéditions et réception des marchandises'),
    ('JUR', 'Juridique', 'Contrats, conformité et gestion des litiges'),
    ('QSE', 'Qualité, Sécurité, Environnement', 'Démarche qualité, audits internes et respect des normes HSE')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;