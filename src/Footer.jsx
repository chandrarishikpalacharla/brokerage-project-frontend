import React from 'react';

const Footer = () => {
  return (
    <footer style={styles.footer}>
        <p style={styles.text}>
            Powered by <strong>Chandra Rishik Palacharla</strong>
        </p>
    </footer>
  );
};

const styles = {
  footer: {
    textAlign: "center",
    padding: "10px",
    marginTop: "20px",
    fontSize: "14px",
    color: "#555"
  },
  text: {
    margin: 0
  }
};

export default Footer;