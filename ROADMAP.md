# Next steps

1. Validate one actual NH38 build against supplier drawings. Add explicit dial blanks, holder profiles, mounting holes, stem heights, hand clearances and crown offsets. Track the source, revision and uncertainty of each part. Leave unknown pairings unverified.
2. Improve the rear bridges, gear train, jewel seats and contact shading. Calibrate sapphire transmission against macro photographs and measure the cost of dynamic shadows on mobile devices.
3. Extend the wrist diagram to show lug curvature and end links. Add saved-build comparison, a 12-slot display box, custom dial artwork placement, and optional illustrative lume decay. Keep them separate from parts verification.
4. Add device-specific visual regression baselines and test touch gestures on physical iOS and Android devices.

## First scoped handoff

A useful independent task is to persist the proposed NH38 dial diameter entered under Build summary. Today it is a temporary calculator input. Keep the geometric comparison separate from the 3D preview until a specific case drawing is available.

- Own the build schema, fit calculator state, and related tests. Keep the nominal dimension optional for older files and never imply a supplier measurement.
- Round-trip a nondefault diameter through save, reload, duplicate, undo, JSON export and import. Reject negative, nonfinite or malformed inputs. Retain the existing version 1 import path.
- Verify that 28.50 mm gives 0.10 mm overlap per side on the modeled 36 mm case and 1.90 mm gap on the 40 mm case. Neither result certifies fit. Check that NH35 and NH36 builds still load.
- Leave rendering and component geometry unchanged. Run the commands in README.md and capture the updated panel on desktop and mobile.
