import "../assets/Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-section">
          <h3>SecureNet</h3>
          <p>
            Providing trusted security solutions to protect your data,
            systems, and privacy.
          </p>
        </div>

        <div className="footer-section">
          <h4>Services</h4>
          <ul>
            <li>Network Security</li>
            <li>Penetration Testing</li>
            <li>Risk Assessment</li>
            <li>Cloud Security</li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Quick Links</h4>
          <ul>
            <li>About Us</li>
            <li>Careers</li>
            <li>Blog</li>
            <li>Contact</li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Contact</h4>
          <p>Email: security@securenet.com</p>
          <p>Phone: +20 100 000 0000</p>
        </div>

      </div>

      <div className="footer-bottom">
        © 2025 SecureNet. All rights reserved.
      </div>
    </footer>
  );
}
