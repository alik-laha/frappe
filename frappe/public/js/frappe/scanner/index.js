frappe.provide("frappe.ui");

frappe.ui.Scanner = class Scanner {
	constructor(options) {
		this.dialog = null;
		this.handler = null;
		this.options = options;
		this.is_alive = false;
		this.torch_on = false;

		if (!("multiple" in this.options)) {
			this.options.multiple = false;
		}
		if (options.container) {
			this.$scan_area = $(options.container);
			this.scan_area_id = frappe.dom.set_unique_id(this.$scan_area);
		}
		if (options.dialog) {
			this.dialog = this.make_dialog();
			this.dialog.show();
		}
	}

	scan() {
		this.load_lib().then(() => this.start_scan());
	}

	start_scan() {
		if (!this.handler) {
			this.handler = new Html5Qrcode(this.scan_area_id); // eslint-disable-line
		}
		this.handler
			.start(
				{ facingMode: "environment" },
				{ fps: 10, qrbox: 250 },
				(decodedText, decodedResult) => {
					if (this.options.on_scan) {
						try {
							this.options.on_scan(decodedResult);
						} catch (error) {
							console.error(error);
						}
					}
					if (!this.options.multiple) {
						this.stop_scan();
						this.hide_dialog();
					}
				},
				(errorMessage) => {
					// parse error, ignore it.
				}
			)
			.then(() => {
				this.is_alive = true;
				this.check_torch_support();
			})
			.catch((err) => {
				this.is_alive = false;
				this.hide_dialog();
			});
	}

	check_torch_support() {
		if (this.handler && this.handler.getRunningTrackCapabilities) {
			const capabilities = this.handler.getRunningTrackCapabilities();
			if (capabilities.torch) {
				this.render_torch_button();
			}
		}
	}

	render_torch_button() {
		if (this.$torch_btn) {
			this.$torch_btn.remove();
		}

		this.$torch_btn = $(`<div class="torch-btn" style="
			position: absolute;
			bottom: 20px;
			right: 20px;
			z-index: 1000;
			cursor: pointer;
			background: rgba(0, 0, 0, 0.7);
			border: 1px solid rgba(255, 255, 255, 0.4);
			border-radius: 50%;
			width: 48px;
			height: 48px;
			display: flex;
			align-items: center;
			justify-content: center;
			color: white;
			transition: all 0.2s ease;
			box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
		">
			${frappe.utils.icon("flashlight", "md")}
		</div>`)
			.appendTo(this.$scan_area)
			.on("click", (e) => {
				e.stopPropagation();
				this.toggle_torch();
			});

		this.$torch_btn.find(".icon").css({
			"opacity": "0.7",
			"transition": "all 0.2s ease"
		});
	}

	toggle_torch() {
		this.torch_on = !this.torch_on;
		this.handler
			.applyVideoConstraints({
				advanced: [{ torch: this.torch_on }],
			})
			.then(() => {
				const icon = this.$torch_btn.find(".icon");
				if (this.torch_on) {
					icon.css({
						"opacity": "1",
						"color": "#fbbf24"
					});
					this.$torch_btn.css("border-color", "#fbbf24");
				} else {
					icon.css({
						"opacity": "0.7",
						"color": "white"
					});
					this.$torch_btn.css("border-color", "rgba(255, 255, 255, 0.4)");
				}
			})
			.catch((err) => {
				this.torch_on = !this.torch_on;
			});
	}

	stop_scan() {
		if (this.handler && this.is_alive) {
			this.handler.stop().then(() => {
				this.is_alive = false;
				this.torch_on = false;
				this.$scan_area.empty();
				this.hide_dialog();
			});
		}
	}

	make_dialog() {
		let dialog = new frappe.ui.Dialog({
			title: __("Scan QRCode"),
			fields: [
				{
					fieldtype: "HTML",
					fieldname: "scan_area",
				},
			],
			on_page_show: () => {
				this.$scan_area = dialog.get_field("scan_area").$wrapper;
				this.$scan_area.addClass("barcode-scanner");
				this.$scan_area.css("position", "relative");
				this.scan_area_id = frappe.dom.set_unique_id(this.$scan_area);

				this.scan();
			},
			on_hide: () => {
				this.stop_scan();
			},
			minimizable: this.options.minimizable,
			primary_action_label: this.options.primary_action_label,
			primary_action: this.options.primary_action,
		});
		return dialog;
	}

	hide_dialog() {
		this.dialog && this.dialog.hide();
	}

	load_lib() {
		return frappe.require("/assets/frappe/node_modules/html5-qrcode/html5-qrcode.min.js");
	}
};
