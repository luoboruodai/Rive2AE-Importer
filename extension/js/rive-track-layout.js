/*
MIT License

Copyright (c) 2020 Rive

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Property wire widths from rive-runtime CoreRegistry (02eb3691, MIT).
// Only keyed object/property identifiers and frame times are inspected here.
// All timeline evaluation, easing, paths and drawing still run in Rive.
window.RiveTrackLayout = (() => {
  const wire = new Map();
  for (const id of [
    5, 23, 40, 48, 49, 51, 53, 56, 57, 59, 60, 61, 67, 68, 69, 92, 93, 95,
    102, 103, 110, 111, 112, 113, 117, 118, 119, 120, 121, 122, 125, 128, 129, 136, 149, 151,
    152, 155, 156, 158, 160, 165, 167, 168, 171, 173, 175, 178, 179, 180, 195, 197, 198, 204,
    206, 210, 218, 221, 222, 224, 225, 227, 228, 236, 237, 240, 249, 269, 270, 271, 272, 273,
    279, 281, 284, 287, 289, 296, 298, 301, 302, 312, 313, 316, 320, 325, 326, 335, 349, 350,
    356, 357, 377, 378, 389, 392, 393, 399, 400, 405, 408, 412, 414, 415, 418, 446, 449, 450,
    452, 453, 454, 455, 459, 460, 466, 468, 470, 487, 489, 490, 493, 494, 535, 536, 537, 538,
    546, 549, 550, 554, 560, 565, 566, 574, 577, 583, 586, 587, 589, 590, 591, 596, 597, 598,
    599, 604, 605, 607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 617, 618, 619, 620, 621,
    622, 623, 624, 625, 626, 627, 628, 629, 630, 631, 632, 637, 650, 653, 655, 656, 660, 665,
    666, 667, 668, 669, 672, 673, 677, 679, 682, 683, 685, 686, 687, 689, 705, 708, 709, 713,
    714, 715, 722, 725, 726, 727, 731, 743, 745, 746, 747, 748, 757, 758, 764, 765, 775, 776,
    778, 800, 814, 816, 823, 824, 835, 846, 848, 858, 862, 870, 872, 873, 874, 875, 876, 887,
    892, 893, 912, 922, 930, 931, 932, 934, 935, 952, 956, 957, 962, 965, 966, 971, 972, 973,
    974, 977, 978, 980, 981, 982, 986, 987, 988, 998, 1010, 1011, 1015, 1018, 1019, 1020, 1021, 1022,
    1026, 1027, 1028, 1033, 1045, 1046, 1047, 1048, 1049, 1050, 1059, 1061, 1062, 1064, 1068, 1073, 1074, 1075,
    1076, 1077, 1078, 1087, 1094, 1125, 1127, 1129, 1137, 1138, 1148, 1149
  ]) wire.set(id, "varint");
  for (const id of [
    4, 55, 138, 203, 212, 223, 246, 248, 268, 280, 359, 362, 481, 482, 485, 486, 557, 561,
    572, 578, 579, 582, 588, 635, 654, 662, 711, 744, 766, 817, 866, 868, 871, 911, 920, 926,
    963, 983, 984, 985, 1124, 1126, 1128
  ]) wire.set(id, "length");
  for (const id of [
    7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 25, 26, 31,
    33, 34, 35, 37, 38, 39, 42, 46, 47, 58, 63, 64, 65, 66, 70, 79, 80, 81,
    82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 96, 97, 98, 99, 100, 101, 104, 105,
    106, 107, 108, 109, 114, 115, 116, 123, 124, 126, 127, 140, 157, 161, 162, 163, 166, 172,
    177, 182, 183, 184, 185, 186, 187, 199, 200, 202, 207, 208, 215, 216, 229, 239, 243, 274,
    285, 286, 288, 292, 297, 299, 300, 303, 304, 305, 306, 307, 308, 317, 318, 319, 321, 322,
    323, 324, 327, 328, 329, 330, 331, 332, 334, 336, 337, 338, 339, 340, 363, 366, 367, 368,
    369, 370, 371, 372, 373, 380, 381, 390, 406, 407, 410, 411, 416, 417, 447, 448, 458, 462,
    463, 464, 465, 483, 498, 499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511,
    512, 513, 514, 515, 516, 517, 518, 519, 523, 524, 530, 555, 575, 592, 636, 638, 640, 641,
    642, 643, 644, 645, 651, 652, 663, 664, 675, 681, 690, 692, 697, 698, 699, 700, 706, 707,
    716, 717, 718, 719, 728, 729, 730, 749, 750, 751, 756, 759, 760, 761, 762, 763, 777, 781,
    783, 784, 785, 786, 806, 807, 808, 809, 810, 811, 818, 836, 859, 860, 864, 865, 888, 889,
    894, 907, 908, 975, 976, 1023, 1024, 1029, 1040, 1041, 1057, 1058, 1063, 1065, 1066, 1067, 1069, 1070,
    1071, 1103, 1104, 1105, 1106, 1107, 1150, 1151
  ]) wire.set(id, "word");
  for (const id of [
    32, 41, 50, 62, 94, 141, 164, 174, 181, 188, 189, 190, 191, 192, 193, 194, 196, 201,
    238, 245, 315, 333, 364, 365, 376, 419, 420, 451, 456, 457, 461, 467, 541, 593, 606, 634,
    639, 647, 676, 691, 693, 703, 724, 734, 752, 770, 779, 782, 850, 851, 891, 895, 914, 921,
    953, 954, 955, 979, 989, 990, 991, 992, 993, 994, 995, 996, 997, 1000, 1001, 1002, 1003, 1004,
    1005, 1006, 1007, 1008, 1009, 1014, 1025, 1095, 1098, 1099
  ]) wire.set(id, "byte");
  const keyframes = new Set([84, 37, 29, 450, 171, 1067, 170, 50, 30, 142]);

  // RIVE v7 stores a stream of typed objects. The header supplies wire widths
  // for extension properties that predate or postdate the reader's registry.
  function readBoards(bytes, headersOnly) {
    let offset = 4;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    function uint() {
      let n = 0;
      for (let shift = 0; shift < 70 && offset < bytes.length; shift += 7) {
        const b = bytes[offset++];
        n += (b & 127) * Math.pow(2, shift);
        if (b < 128) return n;
      }
      throw new Error("Incomplete Rive integer");
    }
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== "RIVE" || uint() !== 7) throw new Error("Unknown Rive layout");
    uint(); // minor
    uint(); // file id
    const toc = [];
    for (let id; (id = uint()) !== 0;) toc.push(id);
    const extra = new Map();
    const widths = ["varint", "length", "word", "word"];
    let bits;
    toc.forEach((id, i) => {
      if (i % 4 === 0) {
        bits = view.getUint32(offset, true);
        offset += 4;
      }
      extra.set(id, widths[(bits >>> (2 * (i % 4))) & 3]);
    });
    // These hosts can move independently of their parent timeline's keys.
    const timeDrivenHosts = new Set([92, 95, 96, 97, 98, 559, 603, 637]);
    const boards = [];
    let board, animation, object, channel;
    while (offset < bytes.length) {
      const start = offset;
      const type = uint();
      let objectId = 0, propertyId = 0, frame = 0, defaultMachine = -1;
      for (let id; (id = uint()) !== 0;) {
        const kind = wire.get(id) || extra.get(id);
        if (kind === "varint") {
          const value = uint();
          if (id === 236 && type === 1) defaultMachine = value;
          if (id === 51) objectId = value;
          if (id === 53) propertyId = value;
          if (id === 67) frame = value;
        } else if (kind === "word") offset += 4;
        else if (kind === "byte") offset++;
        else if (kind === "length") {
          const count = uint();
          offset += count;
        } else throw new Error("Unknown Rive field " + id);
      }
      if (headersOnly && type !== 1) continue;
      const record = bytes.subarray(start, offset);
      if (board && timeDrivenHosts.has(type)) board.timeDriven = true;
      if (type === 1) {
        if (board) board.end = start;
        board = { animations: [], end: bytes.length, defaultMachine };
        boards.push(board);
        animation = null;
      } else if (type === 31 && board) {
        animation = { header: record, channels: [], pose: true };
        board.animations.push(animation);
        object = channel = null;
      } else if (type === 25 && animation) {
        object = { id: objectId, header: record };
        channel = null;
      } else if (type === 26 && animation && object) {
        channel = { key: object.id + "/" + propertyId, object, records: [record] };
        animation.channels.push(channel);
      } else if (keyframes.has(type) && animation && channel) {
        channel.records.push(record);
        if (frame !== 0 || type === 171) animation.pose = false;
      } else {
        animation = object = channel = null;
      }
    }
    return boards;
  }

  function prepare(bytes) {
    const pieces = [];
    const layouts = [];
    let copied = 0;
    for (const board of readBoards(bytes)) {
      pieces.push(bytes.subarray(copied, board.end));
      copied = board.end;
      const owners = new Map();
      board.animations.forEach((animation, i) => {
        for (const {key} of animation.channels) {
          if (!owners.has(key)) owners.set(key, new Set());
          owners.get(key).add(i);
        }
      });
      let nextIndex = board.animations.length;
      const tracks = board.animations.map((animation, i) => {
        const groups = new Map();
        for (const channel of animation.channels) {
          const members = owners.get(channel.key);
          const signature = Array.from(members).join(",");
          if (!groups.has(signature)) groups.set(signature, { members, channels: [] });
          groups.get(signature).channels.push(channel);
        }
        const samples = [];
        for (const group of groups.values()) {
          let index = i;
          // Rive exposes apply(weight) per animation. Separate groups of channels
          // only where one weight cannot represent both shared and missing tracks.
          if (groups.size > 1) {
            index = nextIndex++;
            pieces.push(animation.header);
            let lastObject;
            for (const channel of group.channels) {
              if (lastObject !== channel.object) pieces.push(channel.object.header);
              lastObject = channel.object;
              for (const record of channel.records) pieces.push(record);
            }
          }
          samples.push({ index, members: group.members });
        }
        return { pose: animation.pose && !board.timeDriven, samples };
      });
      layouts.push({ tracks, count: nextIndex });
    }
    if (!layouts.some(layout => layout.count !== layout.tracks.length)) return { bytes, layouts };
    const result = new Uint8Array(pieces.reduce((n, p) => n + p.length, 0));
    let pos = 0;
    for (const p of pieces) { result.set(p, pos); pos += p.length; }
    return { bytes: result, layouts };
  }
  function defaultMachines(bytes) {
    try { return readBoards(bytes, true).map(board => board.defaultMachine); }
    catch (error) { return []; } // The runtime can still open newer layouts and list their machines.
  }
  return { prepare, defaultMachines };
})();
