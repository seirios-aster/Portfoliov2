// A fixed-size software shader. Work per frame is independent of screen size
// and device pixel ratio. The browser composites the result at the desired scale.
use std::cell::RefCell;

const SIZE: usize = 192;
type Frame = [[u8; 4]; SIZE * SIZE];

thread_local! {
    static FRAME: RefCell<Frame> = const { RefCell::new([[0; 4]; SIZE * SIZE]) };
}

#[no_mangle]
pub extern "C" fn size() -> usize {
    SIZE
}

// One stable RGBA buffer per Wasm instance, read by ImageData between calls.
#[no_mangle]
pub extern "C" fn pixels() -> *const Frame {
    FRAME.with(|frame| frame.as_ptr())
}

#[no_mangle]
pub extern "C" fn render(time: f32, distortion: f32, red: f32, green: f32, blue: f32) {
    FRAME.with_borrow_mut(|frame| {
        let (a, b) = (time * 0.75).sin_cos();
        let (c, d) = (time * 0.53).sin_cos();
        let step = 2.6 / SIZE as f32;

        for (row, line) in frame.chunks_exact_mut(SIZE).enumerate() {
            let y = (row as f32 + 0.5) * step - 1.3;
            for (col, pixel) in line.iter_mut().enumerate() {
                let x = (col as f32 + 0.5) * step - 1.3;
                // Warp a unit sphere with two rotating waves. Use the warp's
                // derivatives to bend the light along with the silhouette.
                let u = x + distortion * (0.48 * (a * y * y + b * x * y) + 0.15 * c * y);
                let v = y + distortion * (0.48 * (c * x * x - d * x * y) + 0.15 * b * x);
                let depth = 1.0 - u * u - v * v;
                if depth <= 0.0 {
                    *pixel = [0; 4];
                    continue;
                }
                let nx = u + distortion
                    * (0.48 * (u * b * y + v * (2.0 * c * x - d * y)) + 0.15 * b * v);
                let ny = v + distortion
                    * (0.48 * (u * (2.0 * a * y + b * x) - v * d * x) + 0.15 * c * u);
                let inv_len = (nx * nx + ny * ny + depth).sqrt().recip();
                let (nx, ny, nz) = (nx * inv_len, ny * inv_len, depth.sqrt() * inv_len);

                let light = (-0.45 * nx - 0.72 * ny + 0.52 * nz).max(0.0);
                let diffuse = 0.24 + 0.66 * light;
                let gloss = 190.0 * light.powi(32);
                let rim = (1.0 - nz).powi(2);
                let cyan = rim * (1.0 - nx) * 100.0;
                let pink = rim * (1.0 + nx) * 112.0;
                *pixel = [
                    (red * diffuse + gloss + pink) as u8,
                    (green * diffuse + gloss + cyan) as u8,
                    (blue * diffuse + gloss + cyan + pink * 0.8) as u8,
                    (255.0 * depth / (2.0 * step)) as u8,
                ];
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn buffer_is_reused_and_edges_stay_clear() {
        let ptr = pixels();
        for i in 0..120 {
            render(i as f32 * 0.25, 0.44, 124.0, 108.0, 255.0);
            assert_eq!(ptr, pixels());
            FRAME.with_borrow(|frame| {
                assert_eq!(frame[SIZE / 2 * SIZE + SIZE / 2][3], 255);
                for j in 0..SIZE {
                    for index in [j, SIZE * SIZE - 1 - j, j * SIZE, j * SIZE + SIZE - 1] {
                        assert_eq!(frame[index][3], 0);
                    }
                }
            });
        }
    }

    #[test]
    fn time_changes_the_surface() {
        render(0.0, 0.36, 124.0, 108.0, 255.0);
        let first = FRAME.with_borrow(|frame| frame.to_vec());
        render(2.0, 0.36, 124.0, 108.0, 255.0);
        FRAME.with_borrow(|frame| assert!(frame[..] != first));
    }
}
