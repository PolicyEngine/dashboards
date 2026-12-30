import logo from "./policyengine-teal.png";

export default function ChartLogo() {
  return (
    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
      <img
        src={logo.src}
        alt=""
        style={{
          width: 80,
          opacity: 0.8,
        }}
      />
    </div>
  );
}
