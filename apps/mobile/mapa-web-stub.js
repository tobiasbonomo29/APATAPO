// Solo para capturas en web: maqueta de mapa (react-native-maps no corre en navegador).
const React = require('react');
const { View, Text } = require('react-native');
const MapView = React.forwardRef(function MapView(props, ref) {
  React.useImperativeHandle(ref, () => ({ animateToRegion() {}, animateCamera() {}, fitToCoordinates() {} }));
  return React.createElement(View, { style: [props.style, { backgroundColor: '#E8EEE0', overflow: 'hidden' }] },
    React.createElement(View, { style: { position: 'absolute', left: 0, right: 0, top: '38%', height: 14, backgroundColor: '#fff' } }),
    React.createElement(View, { style: { position: 'absolute', top: 0, bottom: 0, left: '30%', width: 12, backgroundColor: '#fff' } }),
    React.createElement(View, { style: { position: 'absolute', top: 0, bottom: 0, left: '72%', width: 10, backgroundColor: '#fff' } }),
    React.createElement(View, { style: { position: 'absolute', left: 0, right: 0, top: '70%', height: 10, backgroundColor: '#fff' } }),
    React.createElement(View, { style: { position: 'absolute', left: '40%', top: '8%', width: 90, height: 60, borderRadius: 12, backgroundColor: '#CFE3B5' } }),
    props.children);
});
let n = 0;
const pos = [['22%','25%'],['55%','48%'],['64%','20%'],['35%','62%'],['78%','70%'],['15%','80%']];
function Marker(props) {
  const p = pos[(n++) % pos.length];
  return React.createElement(View, { style: { position: 'absolute', left: p[0], top: p[1], width: 28, height: 28, borderRadius: 14, backgroundColor: '#C6F432', borderWidth: 3, borderColor: '#0F1B2D' } });
}
module.exports = MapView;
module.exports.default = MapView;
module.exports.Marker = Marker;
module.exports.PROVIDER_GOOGLE = 'google';
