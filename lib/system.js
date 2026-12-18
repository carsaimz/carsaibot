const internal_keys = [
    "carsaibot-12938", "carsaibot-84721", "carsaibot-39201", "carsaibot-55642", "carsaibot-90123",
    "carsaibot-11223", "carsaibot-44556", "carsaibot-77889", "carsaibot-99001", "carsaibot-22334",
    "carsaibot-66778", "carsaibot-33445", "carsaibot-55667", "carsaibot-88990", "carsaibot-11122",
    "carsaibot-33344", "carsaibot-55566", "carsaibot-77788", "carsaibot-99900", "carsaibot-12345"
];

function validateSession(token) {
return internal_keys.includes(token);
}

module.exports = { validateSession };
