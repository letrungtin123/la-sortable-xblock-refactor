function SortableStudioView(runtime, element) {
    var handlerUrl = runtime.handlerUrl(element, 'studio_submit');

    var $displayName = $(element).find('#sortable-display-name');
    var $questionText = $(element).find('#sortable-question-text');
    var $listContainer = $(element).find('#item-list-container');
    var $preview = $(element).find('#sortable-preview');
    var $errorMsg = $(element).find('#sortable-error-message');
    var $dataBridge = $(element).find('#sortable-data-bridge');

    var state = {
        items: []
    };

    // Load initial data
    var rawData = $dataBridge.attr('data-raw');
    if (rawData) {
        try {
            var parsed = JSON.parse(rawData);
            if (parsed.items) {
                state.items = parsed.items;
            }
        } catch (e) {
            console.error("Lỗi parse data ban đầu", e);
        }
    }

    function renderForm() {
        $listContainer.empty();
        if (state.items.length === 0) {
            $listContainer.append('<p style="color:#666;">Chưa có mục nào. Bấm "+ Thêm mục" để bắt đầu.</p>');
        }

        state.items.forEach(function(item, index) {
            item.text = item.text || '';

            var html = '<div class="item-card" style="background: #fff; padding: 12px; border: 1px solid #ddd; border-radius: 4px; display: flex; gap: 10px; align-items: center;">';
            html += '<span style="font-weight: bold; color: #666; min-width: 30px;">' + (index + 1) + '.</span>';
            html += '<input type="text" class="item-text-input" data-index="' + index + '" value="' + item.text + '" placeholder="Nội dung mục..." style="flex: 1; padding: 6px; border: 1px solid #ccc; border-radius: 4px;">';
            html += '<button type="button" class="btn-move-up" data-index="' + index + '" style="background: #6c757d; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;" title="Di chuyển lên">▲</button>';
            html += '<button type="button" class="btn-move-down" data-index="' + index + '" style="background: #6c757d; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;" title="Di chuyển xuống">▼</button>';
            html += '<button type="button" class="btn-delete-item" data-index="' + index + '" style="background: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">Xóa</button>';
            html += '</div>';

            $listContainer.append(html);
        });

        // Binding events
        $listContainer.find('.item-text-input').on('input', function() {
            var idx = $(this).data('index');
            state.items[idx].text = $(this).val();
            renderPreview();
        });

        $listContainer.find('.btn-move-up').on('click', function() {
            var idx = $(this).data('index');
            if (idx > 0) {
                var temp = state.items[idx];
                state.items[idx] = state.items[idx - 1];
                state.items[idx - 1] = temp;
                reassignIds();
                renderForm();
                renderPreview();
            }
        });

        $listContainer.find('.btn-move-down').on('click', function() {
            var idx = $(this).data('index');
            if (idx < state.items.length - 1) {
                var temp = state.items[idx];
                state.items[idx] = state.items[idx + 1];
                state.items[idx + 1] = temp;
                reassignIds();
                renderForm();
                renderPreview();
            }
        });

        $listContainer.find('.btn-delete-item').on('click', function() {
            var idx = $(this).data('index');
            state.items.splice(idx, 1);
            reassignIds();
            renderForm();
            renderPreview();
        });
    }

    function reassignIds() {
        state.items.forEach(function(item, i) {
            item.id = i + 1;
        });
    }

    function renderPreview() {
        $preview.empty();
        if (state.items.length === 0) {
            $preview.append('<p style="color:#999; margin-top:50px; text-align: center;">Chưa có mục nào</p>');
            return;
        }

        state.items.forEach(function(item, index) {
            var itemHtml = '<div style="background: white; padding: 10px 15px; border: 1px solid #ddd; border-radius: 6px; display: flex; align-items: center; gap: 10px;">';
            itemHtml += '<span style="font-weight: bold; color: #0075b4; min-width: 24px;">' + (index + 1) + '.</span>';
            itemHtml += '<span>' + (item.text || '(Chưa nhập)') + '</span>';
            itemHtml += '</div>';
            $preview.append(itemHtml);
        });
    }

    // Nút thêm mục
    $(element).find('#btn-add-item').on('click', function() {
        state.items.push({
            id: state.items.length + 1,
            text: ''
        });
        renderForm();
        renderPreview();
    });

    // Nút Lưu
    $(element).find('.save-button').bind('click', function() {
        // Validate
        if (state.items.length === 0) {
            $errorMsg.text("Vui lòng thêm ít nhất 2 mục.");
            $errorMsg.show();
            return;
        }

        var hasEmpty = false;
        state.items.forEach(function(item) {
            if (!item.text || item.text.trim() === '') {
                hasEmpty = true;
            }
        });

        if (hasEmpty) {
            $errorMsg.text("Vui lòng điền nội dung cho tất cả các mục.");
            $errorMsg.show();
            return;
        }

        reassignIds();

        var payloadData = {
            items: state.items
        };

        var params = {
            'display_name': $displayName.val(),
            'question_text': $questionText.val(),
            'sortable_data': JSON.stringify(payloadData)
        };

        $.ajax({
            type: "POST",
            url: handlerUrl,
            data: JSON.stringify(params),
            success: function(response) {
                if (response.result !== "success") {
                    $errorMsg.text(response.message || "Lỗi không xác định");
                    $errorMsg.show();
                } else {
                    $errorMsg.hide();
                    runtime.notify('save', {state: 'end'});
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                var message = "Lỗi kết nối Server: " + errorThrown;
                $errorMsg.text(message);
                $errorMsg.show();
            }
        });
    });

    // Nút Hủy
    $(element).find('.cancel-button').bind('click', function() {
        runtime.notify('cancel', {});
    });

    // Hiển thị giao diện lúc vừa vào
    renderForm();
    renderPreview();
}
